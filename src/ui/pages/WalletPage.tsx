import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { checkIntegrity, type LedgerEntry } from '../../engine';
import {
  selectBalance,
  selectLedger,
  useSkillSwapStore,
} from '../../store/useSkillSwapStore';
import { CanvasErrorBoundary } from '../3d/CanvasErrorBoundary';
import { CoinFallback } from '../3d/CoinFallback';
import { useSceneEnvironment } from '../3d/webglSupport';
import { formatDateTime } from '../formatTime';
import { getRouteHash } from '../router';

const WalletCoinCanvas = lazy(() => import('../3d/WalletCoinCanvas'));

function useTweenedNumber(
  target: number,
  durationMs = 400,
  resetKey?: string,
): number {
  const [displayed, setDisplayed] = useState(target);
  const currentRef = useRef(target);
  const prevKeyRef = useRef(resetKey);

  useEffect(() => {
    if (prevKeyRef.current !== resetKey) {
      prevKeyRef.current = resetKey;
      currentRef.current = target;
      setDisplayed(target);
      return;
    }

    const startVal = currentRef.current;
    if (startVal === target) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      currentRef.current = target;
      setDisplayed(target);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = Math.round(startVal + (target - startVal) * eased);
      currentRef.current = next;
      setDisplayed(next);
      if (t < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        currentRef.current = target;
        setDisplayed(target);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [target, durationMs, resetKey]);

  return displayed;
}

function formatEntryType(type: LedgerEntry['type']): string {
  switch (type) {
    case 'booking':
      return 'Booking';
    case 'refund':
      return 'Refund';
    case 'earning':
      return 'Earning';
  }
}

function formatSignedAmount(amount: number): string {
  if (amount > 0) return `+${amount}`;
  return String(amount);
}

function amountClass(amount: number): string {
  if (amount > 0) return 'ledger-amount ledger-amount--pos';
  if (amount < 0) return 'ledger-amount ledger-amount--neg';
  return 'ledger-amount ledger-amount--zero';
}

export function WalletPage() {
  const appState = useSkillSwapStore((s) => s.appState);
  const currentMemberId = useSkillSwapStore((s) => s.currentMemberId);
  const { canRender3D, reducedMotion } = useSceneEnvironment();

  const balance = selectBalance(appState, currentMemberId);
  const displayedBalance = useTweenedNumber(balance, 400, currentMemberId);
  const ledger = selectLedger(currentMemberId, appState);
  const integrity = checkIntegrity(appState);

  const [reacting, setReacting] = useState(false);
  const prevBalanceRef = useRef({ memberId: currentMemberId, balance });

  useEffect(() => {
    const prev = prevBalanceRef.current;
    if (prev.memberId === currentMemberId && prev.balance !== balance && !reducedMotion) {
      setReacting(true);
      const timer = window.setTimeout(() => setReacting(false), 450);
      prevBalanceRef.current = { memberId: currentMemberId, balance };
      return () => window.clearTimeout(timer);
    }
    prevBalanceRef.current = { memberId: currentMemberId, balance };
  }, [balance, currentMemberId, reducedMotion]);

  const memberIntegrityOk =
    Boolean(integrity.perMember[currentMemberId]) && integrity.ok;

  const bookingById = new Map(appState.bookings.map((b) => [b.id, b]));
  const offerById = new Map(appState.offers.map((o) => [o.id, o]));

  const resolveSessionTitle = (entry: LedgerEntry): string => {
    const booking = bookingById.get(entry.bookingId);
    const offer = booking ? offerById.get(booking.offerId) : undefined;
    return offer ? offer.title : entry.note;
  };

  const coinFallback = <CoinFallback variant="wallet" reacting={reacting} />;

  return (
    <section aria-labelledby="wallet-heading">
      <div className="page-header">
        <h1 id="wallet-heading" className="page-title">
          Wallet
        </h1>
        <p className="page-meta tabular-nums">
          {ledger.length} {ledger.length === 1 ? 'entry' : 'entries'}
        </p>
      </div>

      <div className="wallet-hero-card">
        <div className="wallet-balance-group">
          <div className="wallet-coin-slot">
            {canRender3D ? (
              <CanvasErrorBoundary fallback={coinFallback}>
                <Suspense fallback={coinFallback}>
                  <WalletCoinCanvas balance={balance} />
                </Suspense>
              </CanvasErrorBoundary>
            ) : (
              coinFallback
            )}
          </div>
          <div>
            <p className="wallet-balance-label">Current balance</p>
            <p className="wallet-balance-value tabular-nums">
              <span>{displayedBalance}</span>
              <span className="wallet-balance-unit">
                {balance === 1 ? 'credit' : 'credits'}
              </span>
            </p>
          </div>
        </div>

        <div
          className={`integrity-line ${
            memberIntegrityOk ? 'integrity-line--ok' : 'integrity-line--error'
          }`}
          role={memberIntegrityOk ? undefined : 'alert'}
        >
          <span className="tabular-nums">10 + ledger sum = {balance}</span>
          {memberIntegrityOk ? (
            <span className="integrity-status--ok">✓ Ledger matches balance</span>
          ) : (
            <span className="integrity-status--error">
              ! Integrity check failed
            </span>
          )}
        </div>
      </div>

      <h2 className="section-heading">Ledger history</h2>

      {ledger.length === 0 ? (
        <div className="empty-state">
          <p>
            No credit movements yet. Browse skills to book your first session or
            host one to earn credits.
          </p>
          <a href={getRouteHash('marketplace')} className="btn btn-primary">
            Browse skills
          </a>
        </div>
      ) : (
        <>
          <div className="ledger-table-wrap">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th scope="col">Date &amp; time</th>
                  <th scope="col">Type</th>
                  <th scope="col">Session</th>
                  <th scope="col">Booking ID</th>
                  <th scope="col" className="col-amount">
                    Amount
                  </th>
                </tr>
              </thead>
              <tbody>
                {ledger.map((entry) => (
                  <tr key={entry.id}>
                    <td className="tabular-nums">
                      {formatDateTime(entry.createdAtMs)}
                    </td>
                    <td>{formatEntryType(entry.type)}</td>
                    <td>{resolveSessionTitle(entry)}</td>
                    <td className="tabular-nums">{entry.bookingId}</td>
                    <td className={`col-amount tabular-nums ${amountClass(entry.amount)}`}>
                      {formatSignedAmount(entry.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="ledger-mobile-list" aria-label="Ledger entries">
            {ledger.map((entry) => (
              <li key={entry.id} className="ledger-mobile-card">
                <div className="ledger-mobile-top">
                  <span className="ledger-type">{formatEntryType(entry.type)}</span>
                  <span className={`tabular-nums ${amountClass(entry.amount)}`}>
                    {formatSignedAmount(entry.amount)} cr
                  </span>
                </div>
                <div className="ledger-session-title">
                  {resolveSessionTitle(entry)}
                </div>
                <div className="ledger-meta tabular-nums">
                  <span>{formatDateTime(entry.createdAtMs)}</span>
                  <span>{entry.bookingId}</span>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
