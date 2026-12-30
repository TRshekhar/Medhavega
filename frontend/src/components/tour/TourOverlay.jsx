import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import Button from '../ui/Button.jsx';
import { samePath, useTour } from '../../context/TourContext.jsx';
import { tour } from '../../content/tour.js';

const L = tour.labels;
const PAD = 8; // space around the highlighted thing
const GAP = 14; // space between the highlight and the card
const CARD_W = 372;

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function useTargetRect(step, enabled) {
  const [rect, setRect] = useState(null);
  useEffect(() => {
    if (!enabled || !step?.target) {
      setRect(null);
      return undefined;
    }
    let frame;
    let scrolled = false;
    const tick = () => {
      const el = document.querySelector(`[data-tour="${step.target}"]`);
      const box = el?.getBoundingClientRect();
      if (el && box.width > 0 && box.height > 0) {
        if (!scrolled) {
          scrolled = true;
          const narrow = window.innerWidth < 640;
          // On a phone the card sits at the bottom, so bring the target to the top part of the screen.
          el.scrollIntoView({ block: narrow ? 'start' : 'center', behavior: reduced() ? 'auto' : 'smooth' });
          if (narrow) window.setTimeout(() => window.scrollBy({ top: -84 }), 30);
        }
        const next = { top: Math.round(box.top), left: Math.round(box.left), width: Math.round(box.width), height: Math.round(box.height) };
        setRect((prev) => (prev && prev.top === next.top && prev.left === next.left && prev.width === next.width && prev.height === next.height ? prev : next));
      } else {
        setRect((prev) => (prev ? null : prev));
      }
      frame = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(frame);
  }, [step?.id, step?.target, enabled]);
  return rect;
}

// Where the card goes: next to the highlighted thing when there is room, else pinned to a corner.
function place(rect, side, cardH, vw, vh) {
  if (vw < 640) return { left: 12, right: 12, bottom: 12, width: 'auto' };
  if (!rect) return { left: Math.max(12, (vw - CARD_W) / 2), top: Math.max(12, (vh - cardH) / 2), width: CARD_W };
  const left = Math.min(Math.max(12, rect.left), vw - CARD_W - 12);
  const below = rect.top + rect.height + PAD + GAP;
  const above = rect.top - PAD - GAP - cardH;
  const tall = rect.height > vh * 0.6;
  if (!tall && side !== 'top' && below + cardH <= vh - 12) return { left, top: below, width: CARD_W };
  if (!tall && above >= 12) return { left, top: above, width: CARD_W };
  if (!tall && below + cardH <= vh - 12) return { left, top: below, width: CARD_W };
  return { right: 16, bottom: 16, width: CARD_W };
}

export default function TourOverlay() {
  const { status, step, index, total, next, back, stop, goTo } = useTour();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const running = status === 'running' && Boolean(step);
  const onPage = running && samePath(pathname, step.page);
  const rect = useTargetRect(step, onPage);
  const card = useRef(null);
  const [cardH, setCardH] = useState(190);
  const [size, setSize] = useState({ w: window.innerWidth, h: window.innerHeight });

  useEffect(() => {
    const onResize = () => setSize({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useLayoutEffect(() => {
    if (card.current) setCardH(card.current.offsetHeight);
  });

  // The person clicks the highlighted thing themselves: that is the "next".
  useEffect(() => {
    if (!onPage || step.advance !== 'click' || !step.target) return undefined;
    const onClick = (event) => {
      if (event.target.closest?.(`[data-tour="${step.target}"]`)) window.setTimeout(() => goTo(index + 1), 0);
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [onPage, step, index, goTo]);

  // Esc leaves the tour; focus moves to the card so keyboard and screen reader users follow along.
  useEffect(() => {
    if (!running) return undefined;
    const onKey = (event) => event.key === 'Escape' && stop('dismissed');
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [running, stop]);

  useEffect(() => {
    if (onPage) card.current?.focus({ preventScroll: true });
  }, [onPage, step?.id]);

  if (!running) return null;

  // Wandered off: a small bar instead of the highlight.
  if (!onPage) {
    return createPortal(
      <div role="status" className="fixed bottom-4 left-4 right-4 z-[70] mx-auto flex max-w-md flex-wrap items-center gap-3 rounded-lg border border-line bg-surface p-4 shadow-pop sm:left-auto sm:mx-0">
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{L.pausedTitle}</p>
          <p className="text-sm text-muted">{L.pausedText}</p>
        </div>
        <Button size="sm" onClick={() => navigate(step.resume || step.page)}>{L.resume}</Button>
        <Button size="sm" variant="ghost" onClick={() => stop('dismissed')}>{L.exit}</Button>
      </div>,
      document.body,
    );
  }

  const isLast = index === total - 1;
  const waitingForTarget = step.target && !rect;
  const centred = !step.target;
  const pos = place(centred ? null : rect, step.side, cardH, size.w, size.h);
  const interactive = step.advance !== 'next';
  const missionLabel = tour.missions[step.mission];

  const hole = rect
    ? { top: rect.top - PAD, left: rect.left - PAD, width: rect.width + PAD * 2, height: rect.height + PAD * 2 }
    : null;

  return createPortal(
    <div aria-hidden={false}>
      {/* Dim everything except the highlighted thing. Clicks pass through it, so the real button still works. */}
      {centred && <div className="fixed inset-0 z-[60] bg-ink/55" />}
      {hole && (
        <div
          className="pointer-events-none fixed z-[60] rounded-lg motion-safe:transition-all motion-safe:duration-200"
          style={{ ...hole, boxShadow: '0 0 0 100vmax rgba(15, 23, 42, 0.58), 0 0 0 3px var(--color-action, #1E3A8A)' }}
        />
      )}

      <div
        ref={card}
        tabIndex={-1}
        role="dialog"
        aria-modal="false"
        aria-label={L.region}
        aria-labelledby="tour-title"
        aria-describedby="tour-text"
        className="fixed z-[61] rounded-lg border border-line bg-surface p-5 text-ink shadow-pop outline-none motion-safe:transition-[top,left] motion-safe:duration-200"
        style={pos}
      >
        <p className="label-caps text-action">
          {L.stepOf(index + 1, total)}
          {missionLabel ? ` · ${missionLabel}` : ''}
        </p>
        <h2 id="tour-title" className="mt-1 text-lg">{step.title}</h2>
        <p id="tour-text" className="mt-1.5 text-[0.95rem] text-muted">{step.text}</p>
        {waitingForTarget && <p className="mt-2 text-sm text-muted">{L.waiting}</p>}
        {interactive && !waitingForTarget && <p className="mt-2 text-sm font-semibold text-action">{L.clickHint}</p>}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {index > 0 && <Button size="sm" variant="ghost" onClick={back}>{L.back}</Button>}
          {!interactive && (
            <Button size="sm" onClick={isLast ? () => stop('done') : next}>
              {isLast ? L.finish : step.next || L.next}
            </Button>
          )}
          {step.advance === 'click' && <Button size="sm" variant="outline" onClick={next}>{L.skipStep}</Button>}
          <button type="button" onClick={() => stop('dismissed')} className="ml-auto cursor-pointer text-sm font-semibold text-muted underline-offset-2 hover:underline">
            {L.skip}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
