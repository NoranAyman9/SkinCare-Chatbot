from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from rag_pipeline import ask_bot, clear_memory, serialize_memory


app = FastAPI(
    title="SkinCareBot API",
    version="1.0.0"
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# =====================
# SCHEMAS
# =====================
class ChatRequest(BaseModel):
    message: str


class ChatResponse(BaseModel):
    response: str


# =====================
# ROOT
# =====================
@app.get("/")
def root():
    return {"status": "ok"}


# =====================
# CHAT
# =====================
@app.post("/api/chat", response_model=ChatResponse)
def chat(req: ChatRequest):

    if not req.message.strip():
        raise HTTPException(status_code=400, detail="empty message")

    full = ""

    try:
        for chunk in ask_bot(req.message):
            full += str(chunk)

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    return ChatResponse(response=full)


# =====================
# STREAM
# =====================
@app.post("/api/chat/stream")
def stream(req: ChatRequest):

    if not req.message.strip():
        raise HTTPException(status_code=400)

    def generator():
        try:
            for chunk in ask_bot(req.message):
                yield f"data: {str(chunk)}\n\n"
        except Exception as e:
            yield f"data: ERROR {str(e)}\n\n"
        finally:
            yield "data: DONE\n\n"

    return StreamingResponse(
        generator(),
        media_type="text/event-stream"
    )


# =====================
# CLEAR
# =====================
@app.post("/api/clear")
def clear():
    clear_memory()
    return {"status": "cleared"}


# =====================
# MEMORY
# =====================
@app.get("/api/memory")
def memory():
    return serialize_memory()