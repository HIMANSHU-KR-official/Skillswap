import { motion } from 'framer-motion';
import { lazy, Suspense } from 'react';
import { CanvasErrorBoundary } from '../3d/CanvasErrorBoundary';
import { CoinFallback } from '../3d/CoinFallback';
import { useSceneEnvironment } from '../3d/webglSupport';
import { navigateTo } from '../router';

const HeroCoinCanvas = lazy(() => import('../3d/HeroCoinCanvas'));

export function LandingHero() {
  const { canRender3D, isMobile, reducedMotion } = useSceneEnvironment();

  const fallbackNode = <CoinFallback variant="hero" />;

  return (
    <section className="hero-bleed" aria-labelledby="hero-headline">
      <div className="hero-stage" aria-hidden="true">
        {canRender3D ? (
          <CanvasErrorBoundary fallback={fallbackNode}>
            <Suspense fallback={fallbackNode}>
              <HeroCoinCanvas isMobile={isMobile} />
            </Suspense>
          </CanvasErrorBoundary>
        ) : (
          fallbackNode
        )}
      </div>

      <div className="hero-inner">
        <motion.div
          className="hero-copy"
          initial={reducedMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="roll-pill tabular-nums">Roll no. 2601030114</span>
          <h1 id="hero-headline" className="hero-headline">
            Trade hours, not money.
          </h1>
          <p className="hero-sub">
            Teach what you know for time credits, then spend every hour learning
            a new craft from a peer.
          </p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => navigateTo('marketplace')}
          >
            Browse skills
          </button>
        </motion.div>
      </div>
    </section>
  );
}
