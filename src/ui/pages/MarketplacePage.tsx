import { useMemo, useRef, useState } from 'react';
import {
  CATEGORIES,
  filterAndSortOffers,
  getAverageRating,
  getOpenSlots,
  LEVELS,
  type Category,
  type Level,
  type MarketplaceSort,
} from '../../engine';
import { useSkillSwapStore } from '../../store/useSkillSwapStore';
import { EmptyState } from '../components/EmptyState';
import { OfferCard } from '../components/OfferCard';
import { OfferDetailDialog } from '../components/OfferDetailDialog';

export function MarketplacePage() {
  const appState = useSkillSwapStore((s) => s.appState);
  const currentMemberId = useSkillSwapStore((s) => s.currentMemberId);

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | Category>('All');
  const [level, setLevel] = useState<'All' | Level>('All');
  const [sort, setSort] = useState<MarketplaceSort>('rating-high');
  const [activeOfferId, setActiveOfferId] = useState<string | null>(null);

  const returnFocusRef = useRef<HTMLElement | null>(null);
  const nowMs = Date.now();

  const mentorNameById = useMemo(
    () => new Map(appState.members.map((m) => [m.id, m.name])),
    [appState.members],
  );

  const filteredOffers = useMemo(
    () =>
      filterAndSortOffers(
        appState,
        { query, category, level, sort },
        nowMs,
      ),
    [appState, query, category, level, sort, nowMs],
  );

  const activeOffer = useMemo(
    () => appState.offers.find((o) => o.id === activeOfferId) ?? null,
    [appState.offers, activeOfferId],
  );

  const handleOpenDetail = (offerId: string, triggerEl: HTMLElement | null) => {
    returnFocusRef.current = triggerEl;
    setActiveOfferId(offerId);
  };

  const handleCloseDetail = () => {
    setActiveOfferId(null);
    const trigger = returnFocusRef.current;
    returnFocusRef.current = null;
    requestAnimationFrame(() => {
      trigger?.focus();
    });
  };

  const handleClearFilters = () => {
    setQuery('');
    setCategory('All');
    setLevel('All');
    setSort('rating-high');
  };

  return (
    <section aria-labelledby="marketplace-heading">
      <div className="page-header">
        <h1 id="marketplace-heading" className="page-title">
          Marketplace
        </h1>
        <p className="page-meta tabular-nums">
          {filteredOffers.length}{' '}
          {filteredOffers.length === 1 ? 'offer' : 'offers'}
        </p>
      </div>

      <div className="filter-bar" role="search" aria-label="Filter offers">
        <div className="filter-field">
          <label htmlFor="market-search">Search</label>
          <input
            id="market-search"
            type="search"
            className="input-control"
            placeholder="Title or mentor"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className="filter-field">
          <label htmlFor="market-category">Category</label>
          <select
            id="market-category"
            className="select-control"
            value={category}
            onChange={(e) => setCategory(e.target.value as 'All' | Category)}
          >
            <option value="All">All categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-field">
          <label htmlFor="market-level">Level</label>
          <select
            id="market-level"
            className="select-control"
            value={level}
            onChange={(e) => setLevel(e.target.value as 'All' | Level)}
          >
            <option value="All">All levels</option>
            {LEVELS.map((lvl) => (
              <option key={lvl} value={lvl}>
                {lvl}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-field">
          <label htmlFor="market-sort">Sort</label>
          <select
            id="market-sort"
            className="select-control"
            value={sort}
            onChange={(e) => setSort(e.target.value as MarketplaceSort)}
          >
            <option value="cost-asc">Cost low to high</option>
            <option value="cost-desc">Cost high to low</option>
            <option value="rating-high">Rating high to low</option>
            <option value="rating-low">Rating low to high</option>
          </select>
        </div>
      </div>

      {filteredOffers.length === 0 ? (
        <EmptyState
          message="No skill offers match these filters."
          actionLabel="Clear filters"
          onAction={handleClearFilters}
        />
      ) : (
        <div className="offers-grid">
          {filteredOffers.map((offer) => (
            <OfferCard
              key={offer.id}
              offer={offer}
              mentorName={mentorNameById.get(offer.mentorId) ?? 'Member'}
              averageRating={getAverageRating(appState, offer.id)}
              openSlotCount={getOpenSlots(offer, nowMs).length}
              isOwnOffer={offer.mentorId === currentMemberId}
              onOpenDetail={handleOpenDetail}
            />
          ))}
        </div>
      )}

      <OfferDetailDialog offer={activeOffer} onClose={handleCloseDetail} />
    </section>
  );
}
