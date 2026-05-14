export default function ChatMessage({ message }) {
  const isUser = message.role === "user";

  const now = new Date().toLocaleTimeString("ar-EG", {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className={`msg-row ${isUser ? "user" : "ai"}`}>
      <div className={`msg-avatar ${isUser ? "user" : "ai"}`}>
        {isUser ? "You" : "🌸"}
      </div>

      <div>
        <div className={`bubble ${isUser ? "user" : "ai"}${message.error ? " error" : ""}`}>
          {message.content}
        </div>
        <div className="msg-time">{now}</div>
      </div>
    </div>
  );
}
