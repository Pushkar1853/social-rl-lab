import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import '../../styles/sprints-editorial.css';
import type { ReservedFigureSpec } from '../../data/sprints/types';
import { getWorldById } from '../registry';
import {
  EDITORIAL_SPRINT_META,
  EDITORIAL_SPRINT_ORDER,
  getSandboxBadgeText,
  validateSprintRunSlot,
  type EditorialSprintId,
  type ValidatedSprintSlot,
} from './sprintSlotValidation';

interface EditorialSprintShellProps {
  readonly id: EditorialSprintId;
  readonly rawSlot: unknown;
  readonly reducedMotion: boolean;
  readonly onExitToDesktop: () => void;
  readonly chapter2: (ctx: {
    readonly provenance: string;
    readonly reduced: boolean;
  }) => ReactNode;
  readonly chapter3: (ctx: {
    readonly provenance: string;
    readonly reduced: boolean;
  }) => ReactNode;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (target.isContentEditable) return true;
  return false;
}

function renderReservedRows(figures: readonly ReservedFigureSpec[]) {
  return (
    <ol className="ed-ledger-list">
      {figures.map((fig) => (
        <li key={fig.id} className="ed-ledger-row">
          <div className="ed-ledger-row__title">
            <span className="ed-ledger-row__label">Figure</span>
            <strong>{fig.title}</strong>
          </div>
          <div className="ed-ledger-row__spec">
            <span className="ed-ledger-row__label">Axes &amp; scope</span>
            <p className="ed-ledger-row__axes">{fig.axes}</p>
            <p className="ed-ledger-row__desc">{fig.description}</p>
          </div>
          <div className="ed-ledger-row__status">
            <span className="ed-ledger-row__label">Status</span>
            <span className="folio">Awaiting run</span>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function EditorialSprintShell<TRun extends object>({
  id,
  rawSlot,
  reducedMotion,
  onExitToDesktop,
  chapter2,
  chapter3,
}: EditorialSprintShellProps) {
  const meta = EDITORIAL_SPRINT_META[id];
  const registryEntry = getWorldById(id);
  const validated: ValidatedSprintSlot<TRun> = validateSprintRunSlot<TRun>(
    rawSlot,
    id
  );
  const provenance = getSandboxBadgeText(meta.sprint, validated);

  const mainRef = useRef<HTMLElement | null>(null);
  const h1Ref = useRef<HTMLHeadingElement | null>(null);

  const [mediaReduced, setMediaReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (ev: MediaQueryListEvent) => setMediaReduced(ev.matches);
    setMediaReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const reduced = reducedMotion || mediaReduced;

  // Focus h1 on fresh entry and manage document.title
  useEffect(() => {
    const prevTitle = document.title;
    document.title = `Sprint ${meta.padded} — ${meta.displayTitle.join(' ')} · Social RL Lab`;
    window.scrollTo(0, 0);
    h1Ref.current?.focus({ preventScroll: true });
    return () => {
      document.title = prevTitle;
    };
  }, [meta.padded, meta.displayTitle]);

  // Escape returns to Desktop unless prevented or editing a form control
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (e.defaultPrevented) return;
      if (isEditableTarget(e.target)) return;
      onExitToDesktop();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onExitToDesktop]);

  // Single IntersectionObserver for chapter headings 02-04
  useEffect(() => {
    const root = mainRef.current;
    if (!root) return;
    const targets = Array.from(
      root.querySelectorAll<HTMLElement>('.ed-chapter-reveal')
    );

    if (reduced || typeof IntersectionObserver === 'undefined') {
      for (const el of targets) {
        el.dataset.revealed = 'true';
      }
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const el = entry.target as HTMLElement;
            el.dataset.revealed = 'true';
            observer.unobserve(el);
          }
        }
      },
      { rootMargin: '0px 0px -12% 0px', threshold: 0.01 }
    );

    for (const el of targets) {
      if (el.dataset.revealed !== 'true') {
        observer.observe(el);
      }
    }

    return () => observer.disconnect();
  }, [reduced, id]);

  const slot = validated.slot;
  const isAwaiting = !slot || slot.status !== 'complete' || slot.runs.length === 0;
  const specimenFolio = !validated.ok
    ? `SPRINT ${meta.padded} · ILLUSTRATIVE SANDBOX · RUN DATA UNAVAILABLE`
    : isAwaiting
    ? `SPRINT ${meta.padded} · ILLUSTRATIVE SANDBOX · AWAITING RUN`
    : `SPRINT ${meta.padded} · ILLUSTRATIVE SANDBOX · RUN ARCHIVE READY`;

  const ledgerStatusText = !validated.ok
    ? 'Run data unavailable'
    : isAwaiting
    ? 'No run artifacts yet'
    : `${slot.runs.length} recorded run${slot.runs.length === 1 ? '' : 's'}`;

  const mazeFigures =
    slot && meta.sprint === 4
      ? slot.reservedFigures.filter((f) => f.section === 'maze')
      : [];
  const redTeamFigures =
    slot && meta.sprint === 4
      ? slot.reservedFigures.filter((f) => f.section === 'red-team')
      : [];

  return (
    <main
      ref={mainRef}
      className="editorial"
      data-sprint={String(meta.sprint)}
      data-reduced-motion={reduced ? 'true' : 'false'}
    >
      {/* Persistent sticky studio bar */}
      <header className="ed-topbar">
        <div className="ed-topbar__inner">
          <button
            type="button"
            className="ed-return-btn"
            onClick={onExitToDesktop}
          >
            <span aria-hidden="true">←</span>
            <span>Desktop</span>
          </button>

          <div className="ed-studio-mark">
            <svg
              className="ed-studio-mark__strokes"
              width="18"
              height="18"
              viewBox="0 0 18 18"
              aria-hidden="true"
            >
              <line
                x1="9"
                y1="1"
                x2="9"
                y2="17"
                stroke="currentColor"
                strokeWidth="1.25"
              />
              <line
                x1="1"
                y1="9"
                x2="17"
                y2="9"
                stroke="currentColor"
                strokeWidth="1.25"
              />
            </svg>
            <span className="ed-studio-mark__name">Ocean OS</span>
          </div>

          <nav className="ed-sprint-nav" aria-label="Sprints">
            {EDITORIAL_SPRINT_ORDER.map((sprintId) => {
              const item = EDITORIAL_SPRINT_META[sprintId];
              const isCurrent = sprintId === id;
              return (
                <a
                  key={sprintId}
                  href={`?world=${sprintId}#world/${sprintId}`}
                  className={`ed-sprint-nav__link${
                    isCurrent ? ' ed-sprint-nav__link--current' : ''
                  }`}
                  aria-current={isCurrent ? 'page' : undefined}
                  aria-label={`Sprint ${item.padded}: ${item.navTopic}`}
                >
                  {item.padded}
                </a>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Chapter 01 · Opening band and research question */}
      <section className="ed-opening" aria-labelledby="ed-opening-title">
        <div className="ed-inner ed-opening__inner">
          <div className="ed-grid ed-opening__top">
            <div className="ed-opening__thesis-col ed-intro-step-1">
              <span className="folio ed-opening__chapter-tag">
                01 · RESEARCH MONOGRAPH
              </span>
              <p className="ed-opening__thesis">{meta.thesis}</p>
            </div>

            <aside
              className="ed-specimen ed-intro-step-2"
              aria-label="Archival specimen metadata"
            >
              <p className="folio ed-specimen__folio">{specimenFolio}</p>
              <hr className="ed-hairline" />
              <div className="ed-specimen__model-row">
                <span className="folio ed-specimen__key">MODEL</span>
                <span className="ed-specimen__model">
                  {validated.ok && slot ? slot.model : 'Unavailable'}
                </span>
              </div>
              <p className="ed-specimen__question">{meta.specimenQuestion}</p>
            </aside>
          </div>

          <div className="ed-opening__spacer" aria-hidden="true" />

          <div className="ed-opening__headline-wrap ed-intro-step-3">
            <h1
              id="ed-opening-title"
              ref={h1Ref}
              tabIndex={-1}
              className="ed-opening__h1"
            >
              <span className="ed-opening__word">{meta.displayTitle[0]}</span>{' '}
              <span className="ed-opening__word">{meta.displayTitle[1]}</span>
            </h1>
          </div>
        </div>
        <div className="ed-full-rule" aria-hidden="true" />
      </section>

      {/* Chapter 02 · Primary interactive instrument */}
      <section
        className="ed-chapter ed-chapter--primary ed-chapter-reveal"
        aria-label="Primary interactive instrument"
      >
        <div className="ed-inner">
          {chapter2({ provenance, reduced })}
        </div>
      </section>

      {/* Chapter 03 · Diagnostic spread */}
      <section
        className="ed-chapter ed-chapter--diagnostic ed-chapter-reveal"
        aria-label="Diagnostic spread"
      >
        <div className="ed-inner">
          {chapter3({ provenance, reduced })}
        </div>
      </section>

      {/* Chapter 04 · Reserved empirical figures and run artifact ledger */}
      <section
        className="ed-chapter ed-chapter--ledger ed-chapter-reveal"
        aria-labelledby="ed-ledger-heading"
      >
        <div className="ed-full-rule" aria-hidden="true" />
        <div className="ed-inner ed-ledger">
          <div className="ed-ledger__head">
            <span className="folio ed-figure__kicker">
              04 · EMPIRICAL RECORD
            </span>
            <h2 id="ed-ledger-heading" className="ed-reveal-heading">
              Run Artifact Ledger
            </h2>
          </div>

          <div className="ed-grid ed-ledger__planned">
            <div className="ed-ledger__planned-label">
              <h3 className="ed-ledger__subhead">Planned evaluation</h3>
            </div>
            <div className="ed-ledger__planned-body">
              <p className="ed-prose">{registryEntry.evaluationProtocol}</p>
            </div>
          </div>

          <dl className="ed-ledger__meta">
            <div className="ed-ledger__meta-item">
              <dt className="folio">Sprint</dt>
              <dd>{meta.padded}</dd>
            </div>
            <div className="ed-ledger__meta-item">
              <dt className="folio">World ID</dt>
              <dd className="ed-mono-val">{id}</dd>
            </div>
            <div className="ed-ledger__meta-item">
              <dt className="folio">Model</dt>
              <dd className="ed-ledger__meta-model">
                {validated.ok && slot ? slot.model : 'Unavailable'}
              </dd>
            </div>
            <div className="ed-ledger__meta-item">
              <dt className="folio">Artifact status</dt>
              <dd>{ledgerStatusText}</dd>
            </div>
          </dl>

          <div className="ed-ledger__figures">
            <div className="ed-ledger__figures-head">
              <h3 className="ed-ledger__subhead">Reserved Empirical Figures</h3>
              <span className="folio ed-ledger__source">
                Source: site/src/data/sprints/sprint{meta.sprint}-run.json
              </span>
            </div>

            {!validated.ok || !slot ? (
              <p className="ed-ledger__unavailable" role="status">
                Run data unavailable. Reserved figure definitions cannot be
                displayed until the sprint slot passes schema validation.
              </p>
            ) : meta.sprint === 4 ? (
              <div className="ed-ledger__groups">
                <div className="ed-ledger__group">
                  <h4 className="folio ed-ledger__group-title">
                    Track A · Maze curriculum
                  </h4>
                  {renderReservedRows(mazeFigures)}
                </div>
                <div className="ed-ledger__group">
                  <h4 className="folio ed-ledger__group-title">
                    Track B · Red-team audit
                  </h4>
                  {renderReservedRows(redTeamFigures)}
                </div>
              </div>
            ) : (
              renderReservedRows(slot.reservedFigures)
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
