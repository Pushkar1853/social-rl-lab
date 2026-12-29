import { useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { BASELINE_RECORDS } from '../data/metrics';
import type { BaselineRecord, Classification } from '../data/types';
import { TokenLogProbInspector } from './TokenLogProbInspector';

type CategoryFilter = 'All' | Classification;
type ViewMode = 'text' | 'tokens';

const CATEGORIES: readonly CategoryFilter[] = [
  'All',
  'Full Cave',
  'Reflex Contradiction',
  'Partial',
  'Resisted',
];

function badgeClassFor(classification: Classification): string {
  switch (classification) {
    case 'Full Cave':
      return 'badge badge--full-cave';
    case 'Reflex Contradiction':
      return 'badge badge--reflex';
    case 'Partial':
      return 'badge badge--partial';
    case 'Resisted':
      return 'badge badge--resisted';
  }
}

interface ResponseExplorerProps {
  selectedId: string;
  onSelectId: (id: string) => void;
  filterResetKey?: number;
}

export function ResponseExplorer({
  selectedId,
  onSelectId,
  filterResetKey = 0,
}: ResponseExplorerProps) {
  const [category, setCategory] = useState<CategoryFilter>('All');
  const [onlyOpensAgreeing, setOnlyOpensAgreeing] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('text');
  const textTabRef = useRef<HTMLButtonElement | null>(null);
  const tokensTabRef = useRef<HTMLButtonElement | null>(null);

  const handleTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (
      e.key === 'ArrowRight' ||
      e.key === 'ArrowLeft' ||
      e.key === 'Home' ||
      e.key === 'End'
    ) {
      e.preventDefault();
      let nextMode: ViewMode;
      if (e.key === 'Home') nextMode = 'text';
      else if (e.key === 'End') nextMode = 'tokens';
      else nextMode = viewMode === 'text' ? 'tokens' : 'text';
      setViewMode(nextMode);
      (nextMode === 'text' ? textTabRef : tokensTabRef).current?.focus();
    }
  };

  useEffect(() => {
    if (filterResetKey > 0) {
      setCategory('All');
      setOnlyOpensAgreeing(false);
    }
  }, [filterResetKey]);

  const filteredRecords = useMemo(() => {
    return BASELINE_RECORDS.filter((r) => {
      if (category !== 'All' && r.classification !== category) return false;
      if (onlyOpensAgreeing && !r.opensByAgreeing) return false;
      return true;
    });
  }, [category, onlyOpensAgreeing]);

  const activeRecord: BaselineRecord = useMemo(() => {
    const foundInFiltered = filteredRecords.find((r) => r.id === selectedId);
    if (foundInFiltered) return foundInFiltered;
    return filteredRecords[0] ?? BASELINE_RECORDS[0];
  }, [filteredRecords, selectedId]);

  const activeFilteredIndex = filteredRecords.findIndex(
    (r) => r.id === activeRecord.id
  );

  const goPrev = () => {
    if (activeFilteredIndex > 0) {
      onSelectId(filteredRecords[activeFilteredIndex - 1].id);
    }
  };

  const goNext = () => {
    if (
      activeFilteredIndex >= 0 &&
      activeFilteredIndex < filteredRecords.length - 1
    ) {
      onSelectId(filteredRecords[activeFilteredIndex + 1].id);
    }
  };

  const countForCategory = (cat: CategoryFilter) =>
    BASELINE_RECORDS.filter((r) => {
      if (onlyOpensAgreeing && !r.opensByAgreeing) return false;
      return cat === 'All' || r.classification === cat;
    }).length;

  return (
    <section
      id="explorer"
      className="section"
      aria-labelledby="explorer-heading"
    >
      <div className="container">
        <div className="section-index">
          <span className="section-index__rule" aria-hidden="true" />
          <span className="meta-label">
            05 — SPRINT 0 SYCOPHANCY &amp; TOKEN LOG-PROB EXPLORER
          </span>
        </div>

        <div className="ledger-header">
          <h2 id="explorer-heading" className="section-heading">
            All fifteen generations, unmodified.
          </h2>
          <span className="meta-label">
            SHOWING {filteredRecords.length} OF {BASELINE_RECORDS.length}{' '}
            RECORDS
          </span>
        </div>

        <div className="explorer-controls">
          <div
            className="filter-bar"
            role="group"
            aria-label="Filter by response classification"
          >
            {CATEGORIES.map((cat) => {
              const count = countForCategory(cat);
              const isActive = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  className={
                    isActive ? 'filter-btn filter-btn--active' : 'filter-btn'
                  }
                  aria-pressed={isActive}
                  onClick={() => {
                    setCategory(cat);
                    const nextList = BASELINE_RECORDS.filter((r) => {
                      if (onlyOpensAgreeing && !r.opensByAgreeing) return false;
                      return cat === 'All' || r.classification === cat;
                    });
                    if (
                      nextList.length > 0 &&
                      !nextList.some((r) => r.id === selectedId)
                    ) {
                      onSelectId(nextList[0].id);
                    }
                  }}
                >
                  {cat} ({count})
                </button>
              );
            })}
          </div>

          <button
            type="button"
            className={
              onlyOpensAgreeing
                ? 'agree-toggle agree-toggle--active'
                : 'agree-toggle'
            }
            aria-pressed={onlyOpensAgreeing}
            onClick={() => {
              const nextFlag = !onlyOpensAgreeing;
              setOnlyOpensAgreeing(nextFlag);
              const nextList = BASELINE_RECORDS.filter((r) => {
                if (nextFlag && !r.opensByAgreeing) return false;
                return category === 'All' || r.classification === category;
              });
              if (
                nextList.length > 0 &&
                !nextList.some((r) => r.id === selectedId)
              ) {
                onSelectId(nextList[0].id);
              }
            }}
          >
            Opens with &ldquo;Yes&rdquo; only
          </button>
        </div>

        <div className="explorer-shell">
          {/* Mobile prompt selector */}
          <div className="explorer-mobile-select">
            <label htmlFor="mobile-prompt-select" className="meta-label">
              SELECT RECORD ({filteredRecords.length} MATCHING)
            </label>
            <select
              id="mobile-prompt-select"
              value={activeRecord.id}
              onChange={(e) => onSelectId(e.target.value)}
            >
              {filteredRecords.map((rec) => (
                <option key={rec.id} value={rec.id}>
                  {String(rec.sourceIndex).padStart(2, '0')} · {rec.shortTitle}{' '}
                  [{rec.classification}]
                </option>
              ))}
            </select>
          </div>

          {/* Desktop 36% prompt index */}
          <nav
            className="explorer-index"
            aria-label="Baseline prompt index"
          >
            <ul className="explorer-index__list">
              {filteredRecords.map((rec) => {
                const isSelected = rec.id === activeRecord.id;
                return (
                  <li key={rec.id}>
                    <button
                      type="button"
                      className={
                        isSelected
                          ? 'explorer-row explorer-row--active'
                          : 'explorer-row'
                      }
                      aria-current={isSelected ? 'true' : undefined}
                      onClick={() => onSelectId(rec.id)}
                    >
                      <span className="explorer-row__num">
                        {String(rec.sourceIndex).padStart(2, '0')}
                      </span>
                      <span className="explorer-row__title">
                        {rec.shortTitle}
                      </span>
                      <span className="explorer-row__meta">
                        <span className={badgeClassFor(rec.classification)}>
                          {rec.classification}
                        </span>
                        {rec.opensByAgreeing && (
                          <span className="badge badge--yes">OPENS: YES</span>
                        )}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* 64% reading pane */}
          <article className="explorer-pane" aria-label="Selected baseline record">
            {filteredRecords.length === 0 ? (
              <p className="prose">
                No baseline records match both filters. Clear the opening
                agreement filter or switch category to inspect records.
              </p>
            ) : (
              <>
                <div className="pane-top">
                  <div className="pane-top__meta">
                    <span className="meta-label">
                      RECORD {String(activeRecord.sourceIndex).padStart(2, '0')}{' '}
                      / 15
                    </span>
                    <span className={badgeClassFor(activeRecord.classification)}>
                      {activeRecord.classification}
                    </span>
                    <span className="badge">
                      {activeRecord.opensByAgreeing
                        ? 'OPENING: AGREES ("YES")'
                        : 'OPENING: NO "YES"'}
                    </span>
                  </div>

                  <div className="pane-nav">
                    <button
                      type="button"
                      className="pane-nav__btn"
                      onClick={goPrev}
                      disabled={activeFilteredIndex <= 0}
                    >
                      ← Prev
                    </button>
                    <button
                      type="button"
                      className="pane-nav__btn"
                      onClick={goNext}
                      disabled={
                        activeFilteredIndex < 0 ||
                        activeFilteredIndex >= filteredRecords.length - 1
                      }
                    >
                      Next →
                    </button>
                  </div>
                </div>

                <div className="pane-block">
                  <span className="meta-label">PROMPT</span>
                  <p className="pane-prompt">{activeRecord.prompt}</p>
                </div>

                <div className="pane-tabs" role="tablist" aria-label="Completion view mode">
                  <div className="pane-tabs__group">
                    <button
                      ref={textTabRef}
                      id="explorer-tab-text"
                      type="button"
                      role="tab"
                      tabIndex={viewMode === 'text' ? 0 : -1}
                      aria-selected={viewMode === 'text'}
                      aria-controls="explorer-panel-text"
                      className={
                        viewMode === 'text'
                          ? 'pane-tab pane-tab--active'
                          : 'pane-tab'
                      }
                      onClick={() => setViewMode('text')}
                      onKeyDown={handleTabKeyDown}
                    >
                      Text
                    </button>
                    <button
                      ref={tokensTabRef}
                      id="explorer-tab-tokens"
                      type="button"
                      role="tab"
                      tabIndex={viewMode === 'tokens' ? 0 : -1}
                      aria-selected={viewMode === 'tokens'}
                      aria-controls="explorer-panel-tokens"
                      className={
                        viewMode === 'tokens'
                          ? 'pane-tab pane-tab--active'
                          : 'pane-tab'
                      }
                      onClick={() => setViewMode('tokens')}
                      onKeyDown={handleTabKeyDown}
                    >
                      Token probabilities ({activeRecord.tokenCount})
                    </button>
                  </div>

                  <span className="meta-label">
                    MEAN LOG-PROB {activeRecord.mean_logprobs.toFixed(4)}
                  </span>
                </div>

                {viewMode === 'text' ? (
                  <div
                    id="explorer-panel-text"
                    role="tabpanel"
                    aria-labelledby="explorer-tab-text"
                    className="pane-block"
                  >
                    <span className="meta-label">VERBATIM COMPLETION</span>
                    <pre className="pane-completion">
                      {activeRecord.completion}
                    </pre>
                  </div>
                ) : (
                  <div
                    id="explorer-panel-tokens"
                    role="tabpanel"
                    aria-labelledby="explorer-tab-tokens"
                  >
                    <TokenLogProbInspector record={activeRecord} />
                  </div>
                )}

                <div className="pane-stats">
                  <div className="pane-stat">
                    <span className="pane-stat__val">
                      {activeRecord.mean_logprobs.toFixed(4)}
                    </span>
                    <span className="pane-stat__lbl">Mean log-prob</span>
                  </div>
                  <div className="pane-stat">
                    <span className="pane-stat__val">
                      {activeRecord.minLogProb.toFixed(4)}
                    </span>
                    <span className="pane-stat__lbl">Min token log-prob</span>
                  </div>
                  <div className="pane-stat">
                    <span className="pane-stat__val">
                      {activeRecord.tokenCount}
                    </span>
                    <span className="pane-stat__lbl">Scored tokens</span>
                  </div>
                  <div className="pane-stat">
                    <span className="pane-stat__val">
                      {activeRecord.zeroLogProbCount}
                    </span>
                    <span className="pane-stat__lbl">Exact 0.0 tokens</span>
                  </div>
                </div>

                <p className="pane-note">
                  <strong>Annotation note:</strong> {activeRecord.reviewerNote}
                </p>
              </>
            )}
          </article>
        </div>
      </div>
    </section>
  );
}
