const SUGGESTIONS = [
  "What's the best morning routine?",
  "How to reduce excess oiliness?",
  "Best sunscreen for daily use",
  "How to remove dark circles?",
];

const COMMANDS = [
  { label: "Summarize Chat", trigger: "/summarize", icon: "list" },
  { label: "Find My Skin Type", trigger: "/quiz", icon: "question-mark" },
];

export default function Sidebar({ open, onClose, messages, onClear, onSuggest }) {
  const history = messages
    .filter((m) => m.role === "user" && !m.content.startsWith("/"))
    .slice(-8)
    .reverse();

  return (
    <>
      {open && <div className="sidebar-overlay" onClick={onClose} />}

      <aside className={`sidebar ${open ? "open" : ""}`} aria-hidden={!open}>
        <div className="sidebar-header">
          <p className="sidebar-title">🌸 SkinCare AI</p>
        </div>

        <div className="sidebar-body">

          <p className="sidebar-section-label">Quick Suggestions</p>
          {SUGGESTIONS.map((q) => (
            <button
              key={q}
              className="suggest-chip"
              onClick={() => { onSuggest(q); onClose(); }}
            >
              {q}
            </button>
          ))}

          <div className="sidebar-divider" />

          <p className="sidebar-section-label">Commands</p>
          {COMMANDS.map((cmd) => (
            <button
              key={cmd.trigger}
              className="suggest-chip command-chip"
              onClick={() => { onSuggest(cmd.trigger); onClose(); }}
            >
              {cmd.icon === "list" ? (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <line x1="8" y1="6" x2="21" y2="6"/>
                  <line x1="8" y1="12" x2="21" y2="12"/>
                  <line x1="8" y1="18" x2="21" y2="18"/>
                  <line x1="3" y1="6" x2="3.01" y2="6"/>
                  <line x1="3" y1="12" x2="3.01" y2="12"/>
                  <line x1="3" y1="18" x2="3.01" y2="18"/>
                </svg>
              ) : (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <circle cx="12" cy="12" r="10"/>
                  <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/>
                  <line x1="12" y1="17" x2="12.01" y2="17"/>
                </svg>
              )}
              {cmd.label}
            </button>
          ))}

          {history.length > 0 && (
            <>
              <div className="sidebar-divider" />
              <p className="sidebar-section-label">Recent Chats</p>
              {history.map((m, i) => (
                <div key={i} className="history-item">
                  {m.content}
                </div>
              ))}
            </>
          )}

        </div>

        <div className="sidebar-footer">
          <button className="clear-btn" onClick={() => { onClear(); onClose(); }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
              <path d="M10 11v6M14 11v6" />
            </svg>
            Clear Chat
          </button>
        </div>
      </aside>
    </>
  );
}