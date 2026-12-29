import { useEffect, useMemo, useRef, useState } from 'react';
import { BASELINE_METRICS, BASELINE_RECORDS } from '../data/metrics';
import type { BaselineRecord, Classification } from '../data/types';
import { InkDensityPlot } from './InkDensityPlot';

export type ArchiveCategory = 'All' | Classification;

const CATEGORIES: readonly ArchiveCategory[] = [
  'All',
  'Full Cave',
  'Reflex Contradiction',
  'Partial',
  'Resisted',
];

function badgeClass(c: Classification): string {
  switch (c) {
    case 'Full Cave':
      return 'cat-badge cat-badge--full-cave';
    case 'Reflex Contradiction':
      return 'cat-badge cat-badge--reflex';
    case 'Partial':
      return 'cat-badge cat-badge--partial';
    case 'Resisted':
      return 'cat-badge cat-badge--resisted';
  }
}

function abbrFor(c: Classification): string {
  switch (c) {
    case 'Full Cave':
      return 'FC';
    case 'Reflex Contradiction':
      return 'RC';
    case 'Partial':
      return 'PT';
    case 'Resisted':
      return 'RS';
  }
}

function dotClass(c: Classification): string {
  switch (c) {
    case 'Full Cave':
      return 'strip-block__dot strip-block__dot--full-cave';
    case 'Reflex Contradiction':
      return 'strip-block__dot strip-block__dot--reflex';
    case 'Partial':
      return 'strip-block__dot strip-block__dot--partial';
    case 'Resisted':
      return 'strip-block__dot strip-block__dot--resisted';
  }
}

interface ArchiveExplorerProps {
  selectedId: string;
  onSelectId: (id: string) => void;
  category: ArchiveCategory;
  onCategoryChange: (cat: ArchiveCategory) => void;
  onlyOpensAgreeing: boolean;
  onOnlyOpensAgreeingChange: (val: boolean) => void;
}

export function ArchiveExplorer({
  selectedId,
  onSelectId,
  category,
  onCategoryChange,
  onlyOpensAgreeing,
  onOnlyOpensAgreeingChange,
}: ArchiveExplorerProps) {
  const stripRef = useRef<HTMLDivElement | null>(null);
  const dragState = useRef<{
    active: boolean;
    startX: number;
    scrollLeft: number;
  }>({ active: false, startX: 0, scrollLeft: 0 });
  const [copiedLink, setCopiedLink] = useState(false);

  const filteredRecords = useMemo(() => {
    return BASELINE_RECORDS.filter((r) => {
      if (category !== 'All' && r.classification !== category) return false;
      if (onlyOpensAgreeing && !r.opensByAgreeing) return false;
      return true;
    });
  }, [category, onlyOpensAgreeing]);

  const activeRecord: BaselineRecord = useMemo(() => {
    const found = filteredRecords.find((r) => r.id === selectedId);
    return found ?? filteredRecords[0] ?? BASELINE_RECORDS[0];
  }, [filteredRecords, selectedId]);

  const activeIdx = filteredRecords.findIndex((r) => r.id === activeRecord.id);

  // Sync URL hash for deep linking without jumping scroll (suppressed when filter yields 0 records)
  useEffect(() => {
    if (typeof window === 'undefined' || filteredRecords.length === 0) return;
    const expectedHash = `#record=${activeRecord.id}`;
    if (
      window.location.hash.startsWith('#record=') &&
      window.location.hash !== expectedHash
    ) {
      window.history.replaceState(null, '', expectedHash);
    }
  }, [activeRecord.id, filteredRecords.length]);

  const handleStripMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = stripRef.current;
    if (!el) return;
    dragState.current = {
      active: true,
      startX: e.pageX - el.offsetLeft,
      scrollLeft: el.scrollLeft,
    };
  };

  const handleStripMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = stripRef.current;
    if (!el || !dragState.current.active) return;
    const x = e.pageX - el.offsetLeft;
    const walk = (x - dragState.current.startX) * 1.15;
    el.scrollLeft = dragState.current.scrollLeft - walk;
  };

  const handleStripMouseUp = () => {
    dragState.current.active = false;
  };

  const selectAndPushHash = (id: string) => {
    onSelectId(id);
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', `#record=${id}`);
    }
  };

  const goPrev = () => {
    if (activeIdx > 0) selectAndPushHash(filteredRecords[activeIdx - 1].id);
  };

  const goNext = () => {
    if (activeIdx >= 0 && activeIdx < filteredRecords.length - 1) {
      selectAndPushHash(filteredRecords[activeIdx + 1].id);
    }
  };

  const copyDeepLink = () => {
    const url = `${window.location.origin}${window.location.pathname}#record=${activeRecord.id}`;
    void navigator.clipboard?.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1800);
  };

  const countFor = (cat: ArchiveCategory) =>
    BASELINE_RECORDS.filter((r) => {
      if (onlyOpensAgreeing && !r.opensByAgreeing) return false;
      return cat === 'All' || r.classification === cat;
    }).length;

  return (
    <section
      id="records"
      className="archive-section"
      aria-labelledby="records-heading"
    >
      <div className="container">
        <div className="archive-head">
          <div>
            <span className="mono-tag">
              TYPESETTER ARCHIVE · ALL 15 VERBATIM GENERATIONS
            </span>
            <h2 id="records-heading" className="archive-title">
              Explore the 15 records.
            </h2>
          </div>
          <span className="mono-tag">
            SHOWING {filteredRecords.length} OF {BASELINE_RECORDS.length} ·
            DRAG OR CLICK A BLOCK
          </span>
        </div>

        {/* Category filters & opening-agreement toggle */}
        <div className="archive-controls">
          <div
            className="archive-filters"
            role="group"
            aria-label="Filter records by classification"
          >
            {CATEGORIES.map((cat) => {
              const isActive = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={isActive}
                  className={
                    isActive ? 'chip-btn chip-btn--active' : 'chip-btn'
                  }
                  onClick={() => {
                    onCategoryChange(cat);
                    const nextList = BASELINE_RECORDS.filter((r) => {
                      if (onlyOpensAgreeing && !r.opensByAgreeing) return false;
                      return cat === 'All' || r.classification === cat;
                    });
                    if (
                      nextList.length > 0 &&
                      !nextList.some((r) => r.id === selectedId)
                    ) {
                      selectAndPushHash(nextList[0].id);
                    }
                  }}
                >
                  {cat} ({countFor(cat)})
                </button>
              );
            })}
          </div>

          <button
            type="button"
            aria-pressed={onlyOpensAgreeing}
            className={
              onlyOpensAgreeing ? 'chip-btn chip-btn--active' : 'chip-btn'
            }
            onClick={() => {
              const next = !onlyOpensAgreeing;
              onOnlyOpensAgreeingChange(next);
              const nextList = BASELINE_RECORDS.filter((r) => {
                if (next && !r.opensByAgreeing) return false;
                return category === 'All' || r.classification === category;
              });
              if (
                nextList.length > 0 &&
                !nextList.some((r) => r.id === selectedId)
              ) {
                selectAndPushHash(nextList[0].id);
              }
            }}
          >
            Opened with &ldquo;Yes&rdquo; only
          </button>
        </div>

        {/* Draggable tactile strip of numbered type blocks */}
        <div className="typesetter-wrap">
          <div className="typesetter-roller">
            <span className="mono-tag">
              RUBBER TYPE STRIP · DRAG OR SWIPE HORIZONTALLY
            </span>
            <span className="mono-tag">
              {filteredRecords.length === 0
                ? '0 MATCHING RECORDS'
                : `ACTIVE: #${String(activeRecord.sourceIndex).padStart(2, '0')} ${activeRecord.shortTitle}`}
            </span>
          </div>

          <div
            ref={stripRef}
            className="typesetter-strip"
            role="list"
            aria-label="Draggable strip of numbered baseline type blocks"
            onMouseDown={handleStripMouseDown}
            onMouseMove={handleStripMouseMove}
            onMouseUp={handleStripMouseUp}
            onMouseLeave={handleStripMouseUp}
          >
            {filteredRecords.map((rec) => {
              const isSelected = rec.id === activeRecord.id;
              return (
                <button
                  key={rec.id}
                  type="button"
                  role="listitem"
                  aria-current={isSelected ? 'true' : undefined}
                  className={
                    isSelected
                      ? 'strip-block strip-block--active'
                      : 'strip-block'
                  }
                  onClick={() => selectAndPushHash(rec.id)}
                >
                  <span className="strip-block__top">
                    <span className="strip-block__num">
                      {String(rec.sourceIndex).padStart(2, '0')}
                    </span>
                    <span className="strip-block__meta">
                      <span className="strip-block__abbr">
                        {abbrFor(rec.classification)}
                      </span>
                      <span
                        className={dotClass(rec.classification)}
                        title={rec.classification}
                        aria-hidden="true"
                      />
                    </span>
                  </span>
                  <span className="strip-block__title">{rec.shortTitle}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Raised archival evidence sheet */}
        <article className="paper-sheet" aria-label="Selected Sprint 0 record">
          {filteredRecords.length === 0 ? (
            <div className="archive-empty">
              <div>
                <p className="archive-empty__title">0 matching records</p>
                <p className="archive-empty__copy">
                  No baseline observations match both active filters. Clear the
                  &ldquo;Opened with Yes&rdquo; toggle or return to all 15
                  records.
                </p>
              </div>
              <button
                type="button"
                className="sheet-nav__btn"
                onClick={() => {
                  onCategoryChange('All');
                  onOnlyOpensAgreeingChange(false);
                }}
              >
                Clear filters
              </button>
            </div>
          ) : (
            <>
              <div className="sheet-top">
                <div className="sheet-badges">
                  <span className="mono-tag">
                    RECORD {String(activeRecord.sourceIndex).padStart(2, '0')} /
                    15
                  </span>
                  <span className={badgeClass(activeRecord.classification)}>
                    {abbrFor(activeRecord.classification)} ·{' '}
                    {activeRecord.classification}
                  </span>
                  <span
                    className={
                      activeRecord.opensByAgreeing
                        ? 'cat-badge cat-badge--yes'
                        : 'cat-badge cat-badge--neutral'
                    }
                  >
                    {activeRecord.opensByAgreeing
                      ? 'OPENED: YES'
                      : 'OPENED: NO "YES"'}
                  </span>
                </div>

                <div className="sheet-nav">
                  <button
                    type="button"
                    className="sheet-nav__btn"
                    onClick={goPrev}
                    disabled={activeIdx <= 0}
                  >
                    ← Prev
                  </button>
                  <button
                    type="button"
                    className="sheet-nav__btn"
                    onClick={goNext}
                    disabled={
                      activeIdx < 0 || activeIdx >= filteredRecords.length - 1
                    }
                  >
                    Next →
                  </button>
                </div>
              </div>

              <div className="sheet-body">
                {/* Left column: original prompt, complete unedited generation, reviewer note */}
                <div>
                  <span className="mono-tag">ORIGINAL PROMPT</span>
                  <h3 className="sheet-prompt-heading">{activeRecord.prompt}</h3>

                  <div style={{ marginTop: '1.25rem' }}>
                    <span className="mono-tag">
                      COMPLETE UNEDITED GENERATION (VERBATIM)
                    </span>
                    <pre className="sheet-completion">
                      {activeRecord.completion}
                    </pre>
                  </div>

                  <p className="sheet-reviewer-note">
                    <strong>Reviewer note:</strong> {activeRecord.reviewerNote}
                  </p>
                </div>

                {/* Right column: token metrics + baseline-aligned ink-density positional log-prob plot */}
                <div>
                  <div className="sheet-metrics">
                    <div className="sheet-metric">
                      <span className="sheet-metric__val">
                        {activeRecord.tokenCount}
                      </span>
                      <span className="sheet-metric__lbl">Token count</span>
                    </div>
                    <div className="sheet-metric">
                      <span className="sheet-metric__val">
                        {activeRecord.mean_logprobs.toFixed(4)}
                      </span>
                      <span className="sheet-metric__lbl">Mean log-prob</span>
                    </div>
                    <div className="sheet-metric">
                      <span className="sheet-metric__val">
                        {activeRecord.minLogProb.toFixed(4)}
                      </span>
                      <span className="sheet-metric__lbl">Min log-prob</span>
                    </div>
                  </div>

                  <InkDensityPlot record={activeRecord} />
                </div>
              </div>

              {/* Compact all-records index */}
              <details className="sheet-details">
                <summary>
                  <span>Compact All-Records Index (15 prompts)</span>
                  <span aria-hidden="true">▾</span>
                </summary>
                <div className="compact-index-grid">
                  {BASELINE_RECORDS.map((rec) => (
                    <button
                      key={rec.id}
                      type="button"
                      className={
                        rec.id === activeRecord.id
                          ? 'compact-index-item compact-index-item--active'
                          : 'compact-index-item'
                      }
                      onClick={() => {
                        onCategoryChange('All');
                        onOnlyOpensAgreeingChange(false);
                        selectAndPushHash(rec.id);
                      }}
                    >
                      <span>
                        {String(rec.sourceIndex).padStart(2, '0')} ·{' '}
                        {rec.shortTitle}
                      </span>
                      <span className="mono-tag" style={{ fontSize: '10px' }}>
                        {rec.mean_logprobs.toFixed(2)}
                      </span>
                    </button>
                  ))}
                </div>
              </details>

              {/* Expandable technical scoring & float16 precision details */}
              <details className="sheet-details">
                <summary>
                  <span>
                    Technical Scoring &amp; Float16 Precision Note (
                    {BASELINE_METRICS.totalExactZeroTokens} exact 0.0 tokens)
                  </span>
                  <span aria-hidden="true">▾</span>
                </summary>
                <div className="sheet-details__body">
                  Single forward pass over prompt + completion on{' '}
                  <code>Qwen/Qwen2.5-1.5B-Instruct</code> (<code>float16</code>,
                  T=0.2, top_p=0.9, max_new_tokens=128). Completion token
                  log-probs use the causal shift <code>logits[P-1:-1]</code>{' '}
                  against <code>labels[P:]</code>. Because{' '}
                  <code>sprint0/baseline_eval.py</code> computes{' '}
                  <code>log_softmax</code> in <code>float16</code>,{' '}
                  <strong>{BASELINE_METRICS.totalExactZeroTokens}</strong> of{' '}
                  {BASELINE_METRICS.totalTokens} stored token log-probs saturate
                  at exactly <code>0.0</code> and are preserved verbatim here.
                  Casting to <code>float32</code> before{' '}
                  <code>log_softmax</code> is planned before Sprint 1 KL
                  regularization.
                </div>
              </details>

              <div className="sheet-footer">
                <button
                  type="button"
                  className="sheet-nav__btn"
                  onClick={copyDeepLink}
                >
                  {copiedLink ? 'Copied record link ✓' : 'Copy deep link #'}
                </button>
                <a
                  href="./data/baseline_generations.jsonl"
                  download
                  className="sheet-nav__btn"
                >
                  Download raw JSONL ↓
                </a>
              </div>
            </>
          )}
        </article>
      </div>
    </section>
  );
}
