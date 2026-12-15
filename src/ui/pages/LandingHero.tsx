import { navigateTo } from '../router';

const CLOCK_TICKS = Array.from({ length: 12 }, (_, i) => i * 30);

export function LandingHero() {
  return (
    <section className="hero-section" aria-labelledby="hero-headline">
      <div className="hero-copy">
        <span className="roll-pill tabular-nums">Roll no. 2601030114</span>
        <h1 id="hero-headline" className="hero-headline">
          Trade hours, not money.
        </h1>
        <p className="hero-sub">
          Teach what you know for time credits, then spend every hour learning a
          new craft from a peer.
        </p>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => navigateTo('marketplace')}
        >
          Browse skills
        </button>
      </div>

      <div className="hero-visual" aria-hidden="true">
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
    </section>
  );
}
