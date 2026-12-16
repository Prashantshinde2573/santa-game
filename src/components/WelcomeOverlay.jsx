export default function WelcomeOverlay({ employeeName, giftCount = 4, muted, onToggleMute, onStart }) {
  return (
    <div className="welcome-overlay">
      <div className="top-utility-row">
        <div className="employee-pill">
          <span className="pill-dot" />
          Christmas Run for <strong>{employeeName}</strong>
        </div>
        <button
          type="button"
          className="icon-btn"
          onClick={onToggleMute}
          aria-label={muted ? 'Unmute sound' : 'Mute sound'}
        >
          {muted ? 'Sound: Off' : 'Sound: On'}
        </button>
      </div>

      <div className="welcome-card">
        <div className="welcome-badge-row">
          <img
            src="/assets/santa.svg"
            alt="Santa Claus ready for a Mario-style Christmas run"
            className="welcome-santa-img"
          />
          <span className="carnival-ribbon">SUPER SANTA BROS • WISHLIST EDITION</span>
        </div>

        <h1 className="welcome-title">Super Santa&apos;s Christmas Run</h1>
        <p className="welcome-subtitle">
          Run, jump &amp; bonk the {giftCount} glowing &ldquo;? Gift Blocks&rdquo; to unlock your Christmas wishlist!
        </p>

        <button type="button" className="cta-primary" onClick={onStart}>
          START ADVENTURE
        </button>

        <p className="welcome-instruction">
          Desktop: <strong>&larr; &rarr; / A D</strong> to run, <strong>Space / &uarr;</strong> to jump &bull; Mobile: On-screen arcade buttons
        </p>
      </div>
    </div>
  );
}
