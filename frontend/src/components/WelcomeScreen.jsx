const SUGGESTIONS = [
  "How do I treat acne?",
  "What's the routine for oily skin?",
  "Best moisturizer for dry skin",
  "How to get rid of hyperpigmentation?",
  "What's the correct order for serums?",
  "Tips for sensitive skin",
];

export default function WelcomeScreen({ onSuggest }) {
  return (
    <div className="welcome">
      <div
        className="deco-petal"
        style={{ width: 320, height: 320, background: "#f2c4d4", top: -80, right: -60 }}
      />
      <div
        className="deco-petal"
        style={{ width: 200, height: 200, background: "#b5c9b8", bottom: 60, left: -40 }}
      />

      <div className="welcome-petals">
        <div className="welcome-circle">
          <svg width="44" height="44" viewBox="0 0 44 44" fill="none">
            <circle cx="22" cy="22" r="6" fill="#e8a0b4" />
            {[0, 60, 120, 180, 240, 300].map((deg, i) => (
              <ellipse
                key={i}
                cx={22 + 10 * Math.cos((deg * Math.PI) / 180)}
                cy={22 + 10 * Math.sin((deg * Math.PI) / 180)}
                rx="5"
                ry="8"
                fill="#f2c4d4"
                transform={`rotate(${deg} ${22 + 10 * Math.cos((deg * Math.PI) / 180)} ${
                  22 + 10 * Math.sin((deg * Math.PI) / 180)
                })`}
              />
            ))}
          </svg>
        </div>
      </div>

      <div>
        <h2 className="welcome-title">Welcome to SkinCare AI</h2>
      </div>

      <p className="welcome-sub">
        Your personal skincare assistant. Ask me about your skin routine,
        acne treatment, best products, and everything related to your skin.
      </p>

      <div className="welcome-divider" />

      <div className="welcome-chips">
        {SUGGESTIONS.map((s) => (
          <button key={s} className="welcome-chip" onClick={() => onSuggest(s)}>
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}