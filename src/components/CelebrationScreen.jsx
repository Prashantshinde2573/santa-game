import { useEffect, useRef } from 'react';

function ConfettiOverlay() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    const colors = ['#C62828', '#F5C542', '#FFFFFF', '#14532D', '#2D8A56'];
    const pieces = Array.from({ length: 120 }, () => ({
      x: Math.random() * width,
      y: Math.random() * -height,
      w: 7 + Math.random() * 7,
      h: 5 + Math.random() * 9,
      vx: (Math.random() - 0.5) * 2.2,
      vy: 2.2 + Math.random() * 3.2,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.14,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));

    let rafId = 0;
    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      for (const p of pieces) {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vRot;
        if (p.y > height + 20) {
          p.y = -20;
          p.x = Math.random() * width;
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      rafId = requestAnimationFrame(draw);
    };
    draw();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return <canvas ref={canvasRef} className="confetti-canvas" aria-hidden="true" />;
}

export default function CelebrationScreen({
  employeeName,
  deliveryAddress,
  mobile,
  gifts,
  muted,
  onToggleMute,
  onPlayAgain,
}) {
  return (
    <div className="celebration-overlay">
      <ConfettiOverlay />

      {/* Glowing Christmas Lights String */}
      <div className="fairy-light-strip" aria-hidden="true">
        {Array.from({ length: 18 }).map((_, i) => (
          <span
            key={i}
            className={`fairy-bulb bulb-${i % 3}`}
            style={{ animationDelay: `${i * 0.14}s` }}
          />
        ))}
      </div>

      <div className="celebration-top-controls">
        <button
          type="button"
          className="hud-btn"
          onClick={onToggleMute}
          aria-label={muted ? 'Unmute sound' : 'Mute sound'}
        >
          {muted ? 'Unmute' : 'Mute'}
        </button>
      </div>

      <div className="celebration-container">
        <div className="celebration-header">
          <img
            src="/assets/santa.svg"
            alt="Celebrating Santa Claus"
            className="celebration-santa"
          />
          <div>
            <div className="celebration-employee-badge">
              {employeeName}&apos;s Official Wishlist
            </div>
            <h1 className="celebration-title">HO HO HO! Wishlist Unlocked!</h1>
            <p className="celebration-subtitle">
              Santa, here&apos;s what I wish for this Christmas!
            </p>
          </div>
        </div>

        <div className="celebration-gifts-grid">
          {gifts.map((gift, idx) => (
            <article
              key={gift.id}
              className="celebration-gift-card"
              style={{ animationDelay: `${idx * 0.14}s` }}
            >
              <div className="celebration-gift-badge">Gift #{idx + 1}</div>
              <div className="celebration-gift-img-wrap">
                <img src={gift.image} alt={gift.name} className="celebration-gift-img" />
              </div>
              <h2 className="celebration-gift-name">{gift.name}</h2>
              <p className="celebration-gift-desc">{gift.description}</p>
              {gift.link && (
                <a
                  href={gift.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="gift-link-btn"
                >
                  Open Wishlist Link
                </a>
              )}
            </article>
          ))}
        </div>

        {(deliveryAddress || mobile) && (
          <section className="celebration-address-card" aria-label="Delivery Address for Santa">
            <span className="address-tag">Delivery Address (For Santa)</span>
            <p className="address-name">{employeeName}</p>
            {deliveryAddress && <p className="address-line">{deliveryAddress}</p>}
            {mobile && (
              <p className="address-mobile">
                Mob: <strong>{mobile}</strong>
              </p>
            )}
          </section>
        )}

        <div className="celebration-footer">
          <p className="happy-christmas-text">Happy Christmas!</p>
          <button type="button" className="cta-primary" onClick={onPlayAgain}>
            Play Again
          </button>
        </div>
      </div>
    </div>
  );
}
