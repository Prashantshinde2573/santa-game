import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import MarioSantaCanvas from './components/MarioSantaCanvas';
import WelcomeOverlay from './components/WelcomeOverlay';
import GameHud from './components/GameHud';
import CelebrationScreen from './components/CelebrationScreen';
import { getWishlistConfig } from './data/wishlistConfig';
import { soundEngine } from './audio/soundEngine';

export default function App() {
  const { employeeName, deliveryAddress, mobile, gifts } = useMemo(() => getWishlistConfig(), []);

  const [phase, setPhase] = useState('welcome'); // 'welcome' | 'playing' | 'celebration'
  const [runId, setRunId] = useState(1);
  const [collectedGifts, setCollectedGifts] = useState(() => gifts.map(() => false));
  const [stats, setStats] = useState({ coins: 0, score: 0 });
  const [activeRevealIndex, setActiveRevealIndex] = useState(null);
  const [hintMessage, setHintMessage] = useState('');
  const [muted, setMuted] = useState(false);

  const touchControlsRef = useRef({ left: false, right: false, jump: false });
  const timersRef = useRef([]);

  const clearAllTimers = useCallback(() => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
  }, []);

  const registerTimer = useCallback((fn, delay) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, delay);
    timersRef.current.push(id);
    return id;
  }, []);

  useEffect(() => {
    return () => {
      clearAllTimers();
      soundEngine.stopMusic();
    };
  }, [clearAllTimers]);

  const resetRunState = useCallback(() => {
    clearAllTimers();
    touchControlsRef.current = { left: false, right: false, jump: false };
    setRunId((n) => n + 1);
    setCollectedGifts(gifts.map(() => false));
    setStats({ coins: 0, score: 0 });
    setActiveRevealIndex(null);
    setHintMessage('');
  }, [clearAllTimers, gifts]);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      if (!next && phase !== 'welcome') {
        soundEngine.startMusic();
      }
      return next;
    });
  }, [phase]);

  const handleStartGame = useCallback(() => {
    resetRunState();
    soundEngine.ensureContext();
    soundEngine.startMusic();
    setPhase('playing');
  }, [resetRunState]);

  const handleRestart = useCallback(() => {
    resetRunState();
    soundEngine.ensureContext();
    if (!muted) {
      soundEngine.startMusic();
    }
    setPhase('playing');
  }, [resetRunState, muted]);

  const handleGiftCollected = useCallback(
    (giftIdx) => {
      setCollectedGifts((prev) => {
        if (prev[giftIdx]) return prev;
        const next = [...prev];
        next[giftIdx] = true;
        return next;
      });
      setHintMessage('');
      setActiveRevealIndex(giftIdx);
      clearAllTimers();
      registerTimer(() => {
        setActiveRevealIndex((curr) => (curr === giftIdx ? null : curr));
      }, 3600);
    },
    [clearAllTimers, registerTimer]
  );

  const handleMissingGiftsHint = useCallback(
    (remaining) => {
      setHintMessage(
        `Grab all ${gifts.length} "? Gift Blocks" before finishing! (${remaining} left behind you)`
      );
      registerTimer(() => setHintMessage(''), 2600);
    },
    [registerTimer, gifts.length]
  );

  const handleLevelComplete = useCallback(() => {
    clearAllTimers();
    touchControlsRef.current = { left: false, right: false, jump: false };
    setActiveRevealIndex(null);
    setPhase('celebration');
    soundEngine.playCelebration();
  }, [clearAllTimers, gifts]);

  return (
    <main className="gallery-stage">
      <MarioSantaCanvas
        phase={phase}
        runId={runId}
        giftCount={gifts.length}
        touchControlsRef={touchControlsRef}
        onGiftCollected={handleGiftCollected}
        onStatsChange={setStats}
        onMissingGiftsHint={handleMissingGiftsHint}
        onLevelComplete={handleLevelComplete}
      />

      {phase === 'welcome' && (
        <WelcomeOverlay
          employeeName={employeeName}
          giftCount={gifts.length}
          muted={muted}
          onToggleMute={handleToggleMute}
          onStart={handleStartGame}
        />
      )}

      {phase === 'playing' && (
        <GameHud
          employeeName={employeeName}
          gifts={gifts}
          collectedGifts={collectedGifts}
          stats={stats}
          activeRevealIndex={activeRevealIndex}
          hintMessage={hintMessage}
          muted={muted}
          touchControlsRef={touchControlsRef}
          onToggleMute={handleToggleMute}
          onRestart={handleRestart}
          onDismissReveal={() => setActiveRevealIndex(null)}
          onSelectGift={(idx) => setActiveRevealIndex(idx)}
        />
      )}

      {phase === 'celebration' && (
        <CelebrationScreen
          employeeName={employeeName}
          deliveryAddress={deliveryAddress}
          mobile={mobile}
          gifts={gifts}
          muted={muted}
          onToggleMute={handleToggleMute}
          onPlayAgain={handleRestart}
        />
      )}
    </main>
  );
}
