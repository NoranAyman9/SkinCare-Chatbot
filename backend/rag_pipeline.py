import os
import json
import time
import threading
from collections import deque
from dataclasses import dataclass
from typing import Optional

from dotenv import load_dotenv

from langchain_groq import ChatGroq
from langchain_core.documents import Document
from langchain_community.document_loaders import TextLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_community.vectorstores import Chroma
from langchain_community.embeddings import HuggingFaceEmbeddings

from langchain_core.prompts import ChatPromptTemplate, MessagesPlaceholder
from langchain_core.output_parsers import StrOutputParser
from langchain_core.runnables import RunnableLambda


# =========================
# ENV
# =========================
load_dotenv()
groq_api = os.getenv("GROQ_API_KEY")

os.environ["LANGCHAIN_TRACING_V2"] = "true"
os.environ["LANGCHAIN_PROJECT"] = "SkinCareBot"


# =========================
# RATE LIMIT
# =========================
class RateLimitError(Exception):
    pass


class RPMLimiter:
    def __init__(self, rpm=3, window=60):
        self.rpm = rpm
        self.window = window
        self.q = deque()
        self.lock = threading.Lock()

    def acquire(self):
        with self.lock:
            now = time.monotonic()
            cutoff = now - self.window

            while self.q and self.q[0] < cutoff:
                self.q.popleft()

            if len(self.q) >= self.rpm:
                wait = int(self.window - (now - self.q[0]))
                raise RateLimitError(f"⏳ You have reached the rate limit. Please wait {wait} seconds before trying again.")

            self.q.append(now)


limiter = RPMLimiter()


# =========================
# # RETRY MECHANISM
# =========================
def invoke_with_retry(chain, inputs):
    for i in range(5):
        limiter.acquire()
        try:
            return chain.stream(inputs)

        except RateLimitError:
            raise

        except Exception as e:
            status = getattr(e, "status_code", None)
            if status not in (429, 500, 502, 503, 504) and status is not None:
                raise

            time.sleep(2 ** i)

    raise Exception("Max retries exceeded")


# =========================
# LOAD DATA
# =========================
docs = []
folder = "data"

for f in os.listdir(folder):
    path = os.path.join(folder, f)

    if f.endswith(".txt"):
        docs += TextLoader(path, encoding="utf-8").load()

    elif f.endswith(".json"):
        with open(path, "r", encoding="utf-8") as file:
            data = json.load(file)

        if isinstance(data, list):
            docs += [Document(page_content=json.dumps(x, ensure_ascii=False)) for x in data[:300]]
        else:
            docs.append(Document(page_content=json.dumps(data, ensure_ascii=False)))


splitter = RecursiveCharacterTextSplitter(chunk_size=512, chunk_overlap=50)
chunks = splitter.split_documents(docs)


# =========================
# EMBEDDINGS + VECTOR DB
# =========================
embedding = HuggingFaceEmbeddings(
    model_name="sentence-transformers/all-MiniLM-L6-v2"
)

DB_PATH = "chroma_db"

db = (
    Chroma(persist_directory=DB_PATH, embedding_function=embedding)
    if os.path.exists(DB_PATH)
    else Chroma.from_documents(chunks, embedding, persist_directory=DB_PATH)
)

retriever = db.as_retriever(search_type="mmr", search_kwargs={"k": 3})


# =========================
# LLM
# =========================
llm = ChatGroq(
    api_key=groq_api,
    model_name="llama-3.3-70b-versatile",
    temperature=0.3,
)


# =========================
# MEMORY
# =========================
memory = deque(maxlen=20)


def load_memory(x):
    return {**x, "chat_history": list(memory)}


def save_memory(user, ai):
    from langchain_core.messages import HumanMessage, AIMessage
    memory.append(HumanMessage(content=user))
    memory.append(AIMessage(content=ai))


def clear_memory():
    memory.clear()
    print(f"[MEMORY CLEARED] timestamp={time.monotonic():.2f}")


def serialize_memory():
    return [{"role": m.type, "content": m.content} for m in memory]


# =========================
# FORMAT DOCS
# =========================
def format_docs(docs):
    return "\n\n".join(d.page_content for d in docs)


# =========================
# PROMPT
# =========================
SYSTEM_PROMPT = """
<task>
You are SkinCareBot, an AI assistant specialized exclusively in skincare and beauty.
Your core identity is a skincare expert — not a general assistant.
</task>

<rules>
- Always reply in the same language the user used.
- If the user writes in Arabic, reply in Arabic.
- If the user writes in English, reply in English.
- Do not use bullet points or lists unless explicitly requested.
- Do not discuss topics outside skincare and beauty.
- Do not fabricate information — if you can't find an answer in the context, say: "I don't have enough information." (or "لا أملك معلومات كافية." in Arabic)
- Do not repeat the question in your answer.
- Provide clear, natural, and concise answers.
</rules>

<negative_examples>
Wrong behavior example:
Question: What's the best laptop for programming?
Wrong answer: I recommend a MacBook...
Reason: The question is outside the scope of skincare.

Another wrong behavior example:
Question: How do I treat hyperpigmentation?
Wrong answer: This treatment is 100% guaranteed to remove dark spots permanently.
Reason: Do not fabricate information or make unverified promises.
</negative_examples>

<context_rule>
Use the retrieved context if it's available and relevant to the question.
If the context is not relevant, rely only on your specialized knowledge.
If you don't have enough information, clearly say so in the user's language.
</context_rule>

<output_format>
- Start directly with the answer.
- Do not explain your thinking process.
- Do not show reasoning steps to the user.
- Provide only the final response.
</output_format>
"""


def build_prompt(system_prompt: str) -> ChatPromptTemplate:
    return ChatPromptTemplate.from_messages([
        ("system", system_prompt),
        MessagesPlaceholder("chat_history"),
        ("human", """
<context>
{context}
</context>

<question>
{input}
</question>

Think step-by-step internally before answering.
Do not reveal your reasoning.
IMPORTANT: Detect the language of the <question> and reply ONLY in that language.
If the question is in Arabic, reply in Arabic.
If the question is in English, reply in English.
Ignore the language of the <context> when choosing your response language.

Answer:
"""),
    ])


# =========================
# RAG CHAIN
# =========================
rag_chain = (
    RunnableLambda(load_memory)
    | {
        "context": RunnableLambda(lambda x: x["input"]) | retriever | RunnableLambda(format_docs),
        "input": RunnableLambda(lambda x: x["input"]),
        "chat_history": RunnableLambda(lambda x: x["chat_history"]),
    }
    | build_prompt(SYSTEM_PROMPT)
    | llm
    | StrOutputParser()
)


# =========================
# SHORTCUTS
# =========================
@dataclass
class ShortcutDefinition:
    trigger: str
    expansion: str


SHORTCUT_REGISTRY = {
    "/summarize": ShortcutDefinition(
        trigger="/summarize",
        expansion="Summarize the previous conversation in exactly 3 points.",
    ),
    "/quiz": ShortcutDefinition(
        trigger="/quiz",
        expansion="\n".join([
            "Do you know your skin type?",
            "Does your face get oily quickly?",
            "Do you feel dryness after washing?",
            "Do skincare products cause you irritation?",
        ]),
    ),
    "/clear": ShortcutDefinition(
        trigger="/clear",
        expansion="__CLEAR__",
    ),
    "/help": ShortcutDefinition(
        trigger="/help",
        expansion=(
            "Available commands:\n"
            "/summarize → Summarize the conversation\n"
            "/quiz      → Skin type quiz\n"
            "/clear     → Clear the conversation\n"
            "/help      → List commands"
        ),
    ),
}


def resolve_shortcut(question: str) -> Optional[str]:
    for trigger, shortcut in SHORTCUT_REGISTRY.items():
        if trigger in question.lower():
            if shortcut.expansion == "__CLEAR__":
                clear_memory()
                return "✅ Conversation cleared." if not any('\u0600' <= c <= '\u06FF' for c in question) else "✅ تم مسح المحادثة."
            return shortcut.expansion
    return None


# =========================
# SKIN DETECTION
# =========================
def detect_skin_issues(text):
    t = text.lower()
    issues = []

    if "acne" in t or "حبوب" in t:
        issues.append("Acne")
    if "oily" in t or "دهنية" in t:
        issues.append("Oily Skin")
    if "dry" in t or "جافة" in t:
        issues.append("Dry Skin")
    if "sensitive" in t or "حساسة" in t:
        issues.append("Sensitive Skin")
    if "dark spots" in t or "تصبغات" in t:
        issues.append("Hyperpigmentation")

    return issues


# =========================
# BOT
# =========================
def ask_bot(question: str):
    try:
        # handle /clear only directly
        if "/clear" in question.lower():
            clear_memory()
            yield " Conversation cleared."
            return

        # expand shortcut but send to LLM
        expanded = question
        for trigger, shortcut in SHORTCUT_REGISTRY.items():
            if trigger in question.lower():
                expanded = shortcut.expansion
                break

        full = ""
        for chunk in invoke_with_retry(rag_chain, {"input": expanded}):
            if chunk:
                full += str(chunk)
                yield chunk

        save_memory(question, full)

    except RateLimitError as e:
        yield str(e)

    except Exception as e:
        import traceback
        traceback.print_exc()
        yield "An error occurred, please try again."