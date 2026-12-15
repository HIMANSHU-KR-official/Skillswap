import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { getPrefersReducedMotion } from '../3d/webglSupport';
import { subscribeCoinFlight } from '../coinFlight';

interface FlightInstance {
  id: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
}

function findVisibleWalletTarget(): DOMRect | null {
  const candidates = document.querySelectorAll<HTMLElement>('[data-wallet-target]');
  for (const el of candidates) {
    const rect = el.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      return rect;
    }
  }
  return null;
}

export function FlightCoinOverlay() {
  const [flights, setFlights] = useState<FlightInstance[]>([]);

  useEffect(() => {
    let nextId = 1;
    return subscribeCoinFlight(({ startX, startY }) => {
      if (getPrefersReducedMotion()) return;
      const targetRect = findVisibleWalletTarget();
      if (!targetRect) return;

      const endX = targetRect.left + targetRect.width / 2;
      const endY = targetRect.top + targetRect.height / 2;
      const id = nextId++;

      setFlights((prev) => [
        ...prev,
        { id, startX, startY, endX, endY },
      ]);
    });
  }, []);

  if (flights.length === 0) return null;

  return (
    <div className="flight-overlay" aria-hidden="true">
      {flights.map((flight) => {
        const midX = (flight.startX + flight.endX) / 2;
        const midY = Math.min(flight.startY, flight.endY) - 48;

        return (
          <motion.div
            key={flight.id}
            className="flying-coin"
            initial={{
              x: flight.startX - 14,
              y: flight.startY - 14,
              scale: 0.9,
              opacity: 1,
            }}
            animate={{
              x: [flight.startX - 14, midX - 14, flight.endX - 14],
              y: [flight.startY - 14, midY - 14, flight.endY - 14],
              scale: [0.9, 1.15, 0.55],
              opacity: [1, 1, 0.15],
            }}
            transition={{
              duration: 0.58,
              ease: [0.22, 1, 0.36, 1],
              times: [0, 0.45, 1],
            }}
            onAnimationComplete={() => {
              setFlights((prev) => prev.filter((item) => item.id !== flight.id));
            }}
          >
            <span className="flying-coin-hand" />
          </motion.div>
        );
      })}
    </div>
  );
}
