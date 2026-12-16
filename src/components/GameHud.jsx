export default function GameHud({
  employeeName,
  gifts,
  collectedGifts,
  stats,
  activeRevealIndex,
  hintMessage,
  muted,
  touchControlsRef,
  onToggleMute,
  onRestart,
  onDismissReveal,
  onSelectGift,
}) {
  const giftCount = collectedGifts.filter(Boolean).length;
  const activeGift = activeRevealIndex !== null ? gifts[activeRevealIndex] : null;

  const setControl = (key, pressed) => (e) => {
    e.preventDefault();
    if (touchControlsRef.current) {
      touchControlsRef.current[key] = pressed;
    }
  };

  return (
    <div className="hud-layer">
      {/* Top Mario-style Arcade Bar */}
      <header className="hud-top-bar">
        <div className="hud-left">
          <div className="hud-chip employee-chip">
            <span className="chip-label">Santa</span>
            <strong className="chip-value">{employeeName}</strong>
          </div>
          <div className="hud-chip">
            <span className="chip-label">Coins</span>
            <strong className="chip-value gold-text">{stats.coins}</strong>
          </div>
          <div className="hud-chip score-chip" aria-live="polite">
            <span className="chip-label">Gifts:</span>
            <strong className="chip-value gold-text">{giftCount}/{gifts.length}</strong>
          </div>
        </div>

        <div className="hud-progress-slots" aria-label="Gift Mystery Blocks progress">
          {gifts.map((gift, idx) => {
            const unlocked = collectedGifts[idx];
            return (
              <button
                key={gift.id}
                type="button"
                className={`progress-slot ${unlocked ? 'is-unlocked' : ''}`}
                onClick={() => unlocked && onSelectGift(idx)}
                disabled={!unlocked}
                title={unlocked ? gift.name : `Hit ?${idx + 1} Gift Block`}
              >
                {unlocked ? (
                  <>
                    <img src={gift.image} alt="" className="slot-thumb" />
                    <span className="slot-name">{gift.name}</span>
                  </>
                ) : (
                  <span className="slot-locked">?{idx + 1} Block</span>
                )}
              </button>
            );
          })}
        </div>

        <div className="hud-actions">
          <button
            type="button"
            className="hud-btn"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute sound' : 'Mute sound'}
          >
            {muted ? 'Unmute' : 'Mute'}
          </button>
          <button type="button" className="hud-btn restart-btn" onClick={onRestart}>
            Restart
          </button>
        </div>
      </header>

      {/* Top-Center Non-Blocking Gift Reveal Toast or Flagpole Hint */}
      <div className="mario-toast-zone">
        {hintMessage && (
          <div className="decoy-toast" role="status">
            {hintMessage}
          </div>
        )}

        {activeGift && (
          <aside className="gift-reveal-card mario-reveal-toast" role="status" aria-live="polite">
            <div className="gift-reveal-image-wrap">
              <img src={activeGift.image} alt={activeGift.name} className="gift-reveal-image" />
            </div>
            <div className="gift-reveal-body">
              <span className="gift-reveal-tag">
                Gift Block #{activeRevealIndex + 1} Unlocked!
              </span>
              <h2 className="gift-reveal-name">{activeGift.name}</h2>
              <p className="gift-reveal-desc">{activeGift.description}</p>
              <div className="gift-reveal-actions">
                {activeGift.link && (
                  <a
                    href={activeGift.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="gift-link-btn"
                  >
                    View Item
                  </a>
                )}
                <button type="button" className="gift-continue-btn" onClick={onDismissReveal}>
                  {giftCount === gifts.length ? 'Run to the Star Flagpole!' : 'Keep Running!'}
                </button>
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* Bottom Controls: Desktop hint + Mobile Arcade D-Pad & Jump */}
      <div className="mario-bottom-controls">
        <div className="touch-dpad">
          <button
            type="button"
            className="arcade-btn"
            onPointerDown={setControl('left', true)}
            onPointerUp={setControl('left', false)}
            onPointerLeave={setControl('left', false)}
            onPointerCancel={setControl('left', false)}
            aria-label="Run Left"
          >
            &larr;
          </button>
          <button
            type="button"
            className="arcade-btn"
            onPointerDown={setControl('right', true)}
            onPointerUp={setControl('right', false)}
            onPointerLeave={setControl('right', false)}
            onPointerCancel={setControl('right', false)}
            aria-label="Run Right"
          >
            &rarr;
          </button>
        </div>

        <div className="hud-instruction-pill desktop-key-hint">
          Run: <strong>&larr; &rarr;</strong> or <strong>A / D</strong> &bull; Jump &amp; Bonk <strong>?</strong> Blocks: <strong>Space / &uarr;</strong> &bull; Reach the <strong>GOAL</strong> Flagpole!
        </div>

        <button
          type="button"
          className="arcade-btn arcade-jump-btn"
          onPointerDown={setControl('jump', true)}
          onPointerUp={setControl('jump', false)}
          onPointerLeave={setControl('jump', false)}
          onPointerCancel={setControl('jump', false)}
          aria-label="Jump"
        >
          JUMP
        </button>
      </div>
    </div>
  );
}
