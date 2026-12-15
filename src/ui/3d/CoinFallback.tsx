const CLOCK_TICKS = Array.from({ length: 12 }, (_, i) => i * 30);

interface CoinFallbackProps {
  variant: 'hero' | 'wallet';
  reacting?: boolean;
}

export function CoinFallback({ variant, reacting = false }: CoinFallbackProps) {
  if (variant === 'wallet') {
    return (
      <div
        className={`wallet-coin-mark ${reacting ? 'wallet-coin-mark--react' : ''}`}
        aria-hidden="true"
      >
        <span className="wallet-coin-hand-a" />
        <span className="wallet-coin-hand-b" />
        <span className="wallet-coin-hub" />
      </div>
    );
  }

  return (
    <div className="hero-fallback-wrap" aria-hidden="true">
      <div className="coin-placeholder">
        {CLOCK_TICKS.map((deg) => (
          <span
            key={deg}
            className="coin-tick"
            style={{ transform: `rotate(${deg}deg)` }}
          />
        ))}
        <span className="coin-hand-hour" />
        <span className="coin-hand-minute" />
        <span className="coin-hub" />
      </div>
    </div>
  );
}
