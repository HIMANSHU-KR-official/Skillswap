import { useEffect, useRef } from 'react';
import { selectBalance, useSkillSwapStore } from '../../store/useSkillSwapStore';
import { getRouteHash, type Route } from '../router';

const MOBILE_TABS: Array<{ route: Route; label: string }> = [
  { route: 'marketplace', label: 'Marketplace' },
  { route: 'wallet', label: 'Wallet' },
  { route: 'sessions', label: 'My sessions' },
  { route: 'mentor', label: 'Mentor desk' },
];

export function MobileTabBar({ route }: { route: Route }) {
  return (
    <nav className="mobile-tabbar" aria-label="Mobile navigation">
      {MOBILE_TABS.map((item) => (
        <a
          key={item.route}
          href={getRouteHash(item.route)}
          className="mobile-tab"
          aria-current={route === item.route ? 'page' : undefined}
        >
          {item.label}
        </a>
      ))}
    </nav>
  );
}

interface MemberSheetProps {
  open: boolean;
  onClose: () => void;
}

export function MemberSheet({ open, onClose }: MemberSheetProps) {
  const appState = useSkillSwapStore((s) => s.appState);
  const currentMemberId = useSkillSwapStore((s) => s.currentMemberId);
  const switchMember = useSkillSwapStore((s) => s.switchMember);
  const resetDemo = useSkillSwapStore((s) => s.resetDemo);

  const selectRef = useRef<HTMLSelectElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    selectRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  const balance = selectBalance(appState, currentMemberId);

  return (
    <div
      className="dialog-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="dialog-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="member-sheet-title"
      >
        <div className="dialog-header">
          <div>
            <h2 id="member-sheet-title" className="dialog-title">
              Member &amp; demo
            </h2>
            <p className="dialog-subtitle tabular-nums">
              Current balance: {balance} {balance === 1 ? 'credit' : 'credits'}
            </p>
          </div>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="sheet-controls">
          <div className="sheet-field">
            <label htmlFor="member-switcher-mobile">Active member</label>
            <select
              ref={selectRef}
              id="member-switcher-mobile"
              className="select-control"
              value={currentMemberId}
              onChange={(e) => switchMember(e.target.value)}
            >
              {appState.members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            className="btn"
            onClick={() => {
              resetDemo();
              onClose();
            }}
          >
            Reset demo
          </button>
        </div>
      </div>
    </div>
  );
}
