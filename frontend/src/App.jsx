import { useState, useRef, useEffect } from "react";
import ChatMessage from "./components/ChatMessage";
import TypingIndicator from "./components/TypingIndicator";
import WelcomeScreen from "./components/WelcomeScreen";
import Sidebar from "./components/Sidebar";
import "./App.css";

const API_BASE = "http://localhost:8000";

export default function App() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const sendMessage = async (text) => {
    const userText = (text || input).trim();
    if (!userText || loading) return;

    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: userText }]);
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userText }),
      });

      if (!res.ok) throw new Error("Server error");
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        { role: "ai", content: data.response },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "ai",
          content: "Connection error. Please try again. 🌸",
          error: true,
        },
      ]);
    } finally {
      setLoading(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  };

  const clearChat = async () => {
    await fetch(`${API_BASE}/api/clear`, { method: "POST" });
    setMessages([]);
  };

  const handleKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="app-shell">
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        messages={messages}
        onClear={clearChat}
        onSuggest={sendMessage}
      />

      <div className={`chat-area ${sidebarOpen ? "shifted" : ""}`}>
        {/* ── Header ── */}
        <header className="header">
          <button
            className="menu-btn"
            onClick={() => setSidebarOpen((o) => !o)}
            aria-label="Toggle sidebar"
          >
            <span />
            <span />
            <span />
          </button>

          <div className="header-center">
            <div className="header-logo">
              <Blossom />
            </div>
            <div>
              <h1 className="header-title">SkinCare AI</h1>
              <p className="header-sub">Your personalized skincare guide</p>
            </div>
          </div>

          <div className="header-orb" aria-hidden="true" />
        </header>

        {/* ── Messages ── */}
        <main className="messages-wrap">
          {messages.length === 0 ? (
            <WelcomeScreen onSuggest={sendMessage} />
          ) : (
            <div className="messages-list">
              {messages.map((m, i) => (
                <ChatMessage key={i} message={m} />
              ))}
              {loading && <TypingIndicator />}
              <div ref={bottomRef} />
            </div>
          )}
        </main>

        {/* ── Input Bar ── */}
        <footer className="input-bar">
          <div className="input-wrap">
            <textarea
              ref={inputRef}
              className="chat-input"
              rows={1}
              placeholder="Ask about your skin…"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKey}
              dir="auto"
            />
            <button
              className={`send-btn ${loading ? "loading" : ""}`}
              onClick={() => sendMessage()}
              disabled={loading || !input.trim()}
              aria-label="Send"
            >
              {loading ? <Spinner /> : <SendIcon />}
            </button>
          </div>
          <p className="input-hint">Press Enter to send · Shift+Enter for new line</p>
        </footer>
      </div>
    </div>
  );
}

/* ── Inline micro-icons ── */
function Blossom() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <circle cx="14" cy="14" r="4" fill="#e8a0b4" />
      {[0, 60, 120, 180, 240, 300].map((deg, i) => (
        <ellipse
          key={i}
          cx={14 + 7 * Math.cos((deg * Math.PI) / 180)}
          cy={14 + 7 * Math.sin((deg * Math.PI) / 180)}
          rx="3.5"
          ry="5.5"
          fill="#f2c4d4"
          transform={`rotate(${deg} ${14 + 7 * Math.cos((deg * Math.PI) / 180)} ${
            14 + 7 * Math.sin((deg * Math.PI) / 180)
          })`}
        />
      ))}
    </svg>
  );
}

function SendIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="22" y1="2" x2="11" y2="13" />
      <polygon points="22 2 15 22 11 13 2 9 22 2" />
    </svg>
  );
}

function Spinner() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83">
        <animateTransform attributeName="transform" type="rotate" from="0 12 12" to="360 12 12" dur="0.8s" repeatCount="indefinite" />
      </path>
    </svg>
  );
}
