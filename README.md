# 🌸 SkinCareBot — Full-Stack AI Skincare Assistant

A production-ready full-stack chatbot built with **FastAPI** + **React**, powered by a RAG pipeline using LangChain, ChromaDB, and Groq's LLM.

---

## 📁 Folder Structure

```
skincare-bot/
├── backend/
│   ├── main.py              ← FastAPI server
│   ├── rag_pipeline.py      ← Your RAG pipeline (place here)
│   ├── requirements.txt
│   ├── .env                 ← GROQ_API_KEY goes here
│   └── data/                ← Your .txt / .json knowledge base files
│
└── frontend/
    ├── index.html
    ├── vite.config.js
    ├── package.json
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── App.css
        └── components/
            ├── ChatMessage.jsx
            ├── TypingIndicator.jsx
            ├── WelcomeScreen.jsx
            └── Sidebar.jsx
```

---

## ⚙️ Backend Setup

### 1. Copy your files into `backend/`

```bash
cp rag_pipeline.py backend/
cp -r data/ backend/data/
```

### 2. Create `.env` in `backend/`

```
GROQ_API_KEY=your_groq_api_key_here
LANGCHAIN_API_KEY=your_langchain_key_here   # optional, for tracing
```

### 3. Install dependencies

```bash
cd backend
python -m venv venv
source venv/bin/activate       # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

### 4. Run the server

```bash
uvicorn main:app --reload --port 8000
```

The API will be live at: **http://localhost:8000**
Interactive docs: **http://localhost:8000/docs**

---

## 🎨 Frontend Setup

### 1. Install dependencies

```bash
cd frontend
npm install
```

### 2. Start the dev server

```bash
npm run dev
```

The app will be live at: **http://localhost:5173**

---

## 🔗 API Reference

### `POST /api/chat`
Send a message and get a skincare AI response.

**Request:**
```json
{ "message": "How do I treat acne?" }
```

**Response:**
```json
{ "response": "AI skincare advice in Arabic..." }
```

---

### `POST /api/chat/stream`
Same as above, but returns a **Server-Sent Events** stream for real-time token delivery.

**Response (SSE):**
```
data: جزء من الإجابة...
data: [DONE]
```

---

### `POST /api/clear`
Clears the bot's conversation memory.

**Response:**
```json
{ "status": "cleared" }
```

---

### `GET /api/memory`
Returns the full serialized chat history (for debugging).

---

## 🧴 Available Chat Shortcuts

| Command       | Action                          |
|---------------|---------------------------------|
| `/summarize`  | Summarize the conversation      |
| `/quiz`       | Take a skin type quiz           |
| `/clear`      | Reset conversation memory       |
| `/help`       | Show all commands               |
| `/debug`      | Debug a problem (dev use)       |

---

## 🚀 Production Build

```bash
# Frontend
cd frontend && npm run build

# Serve static build with FastAPI (add to main.py):
# from fastapi.staticfiles import StaticFiles
# app.mount("/", StaticFiles(directory="../frontend/dist", html=True), name="static")
```

---

## 🛠 Tech Stack

| Layer     | Technology                          |
|-----------|-------------------------------------|
| LLM       | Groq (llama-3.3-70b-versatile)      |
| RAG       | LangChain + ChromaDB + HuggingFace  |
| Backend   | FastAPI + Uvicorn                   |
| Frontend  | React 18 + Vite                     |
| Styling   | Pure CSS (custom skincare aesthetic)|
| Fonts     | Cormorant Garamond + DM Sans        |
