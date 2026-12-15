export interface CoinFlightDetail {
  startX: number;
  startY: number;
}

const COIN_FLIGHT_EVENT = 'skillswap:coin-flight';

export function triggerCoinFlight(sourceEl: HTMLElement | null): void {
  if (typeof window === 'undefined' || !sourceEl) return;
  const rect = sourceEl.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return;

  window.dispatchEvent(
    new CustomEvent<CoinFlightDetail>(COIN_FLIGHT_EVENT, {
      detail: {
        startX: rect.left + rect.width / 2,
        startY: rect.top + rect.height / 2,
      },
    }),
  );
}

export function subscribeCoinFlight(
  handler: (detail: CoinFlightDetail) => void,
): () => void {
  if (typeof window === 'undefined') return () => {};
  const listener = (event: Event) => {
    const custom = event as CustomEvent<CoinFlightDetail>;
    if (custom.detail) {
      handler(custom.detail);
    }
  };
  window.addEventListener(COIN_FLIGHT_EVENT, listener);
  return () => window.removeEventListener(COIN_FLIGHT_EVENT, listener);
}
