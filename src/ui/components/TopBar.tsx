import { selectBalance, useSkillSwapStore } from '../../store/useSkillSwapStore';
import { getRouteHash, type Route } from '../router';

interface TopBarProps {
  route: Route;
  onOpenMobileSheet: () => void;
}

const NAV_ITEMS: Array<{ route: Route; label: string }> = [
  { route: 'marketplace', label: 'Marketplace' },
  { route: 'wallet', label: 'Wallet' },
  { route: 'sessions', label: 'My sessions' },
  { route: 'mentor', label: 'Mentor desk' },
];

export function TopBar({ route, onOpenMobileSheet }: TopBarProps) {
  const appState = useSkillSwapStore((s) => s.appState);
  const currentMemberId = useSkillSwapStore((s) => s.currentMemberId);
  const switchMember = useSkillSwapStore((s) => s.switchMember);
  const resetDemo = useSkillSwapStore((s) => s.resetDemo);

  const balance = selectBalance(appState, currentMemberId);
  const currentMember = appState.members.find((m) => m.id === currentMemberId);

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <a href={getRouteHash('landing')} className="brand-link">
          <span className="brand-mark" aria-hidden="true">
            <span className="balance-dot" />
          </span>
          <span>SkillSwap</span>
        </a>

        <nav className="desktop-nav" aria-label="Primary">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.route}
              href={getRouteHash(item.route)}
              className="nav-link"
              aria-current={route === item.route ? 'page' : undefined}
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="topbar-controls">
          <span className="balance-badge tabular-nums" aria-label={`Balance: ${balance} credits`}>
            <span className="balance-dot" aria-hidden="true" />
            {balance} {balance === 1 ? 'credit' : 'credits'}
          </span>

          <div className="member-field">
            <label htmlFor="member-switcher-desktop">Member</label>
            <select
              id="member-switcher-desktop"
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

          <button type="button" className="btn btn-ghost" onClick={resetDemo}>
            Reset demo
          </button>
        </div>

        <div className="topbar-mobile-actions">
          <span className="balance-badge tabular-nums" aria-label={`Balance: ${balance} credits`}>
            <span className="balance-dot" aria-hidden="true" />
            {balance} cr
          </span>
          <button
            type="button"
            className="btn"
            onClick={onOpenMobileSheet}
            aria-haspopup="dialog"
          >
            {currentMember?.name ?? 'Member'}
          </button>
        </div>
      </div>
    </header>
  );
}
