import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';
import { tour } from '../content/tour.js';
import { ROUTES } from '../config/routes';

/*
  The first-time tour: which step the person is on, kept per account in this browser so a refresh or a
  visit to another page does not lose their place.

  status: 'idle'      never offered (a new person is asked on Home)
          'running'   on a step
          'dismissed' said "Not now" or left early (not asked again, can still start it from Home)
          'done'      finished
*/

const TourContext = createContext(null);
const STEPS = tour.steps;

const keyFor = (user) => `bb_tour_${user?.id ?? user?.email ?? 'anon'}`;

function load(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || 'null');
    if (saved && ['idle', 'running', 'dismissed', 'done'].includes(saved.status)) {
      return { status: saved.status, index: Math.min(Math.max(Number(saved.index) || 0, 0), STEPS.length - 1) };
    }
  } catch {
    /* private window or blocked storage: the tour just forgets its place */
  }
  return { status: 'idle', index: 0 };
}

const samePath = (a, b) => (a || '').replace(/\/+$/, '') === (b || '').replace(/\/+$/, '');

export function TourProvider({ children }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const key = keyFor(user);
  const [state, setState] = useState(() => load(key));
  const loadedKey = useRef(key);

  // A different account in the same browser has its own place.
  useEffect(() => {
    if (loadedKey.current !== key) {
      loadedKey.current = key;
      setState(load(key));
    }
  }, [key]);

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {
      /* nothing to do */
    }
  }, [key, state]);

  const step = state.status === 'running' ? STEPS[state.index] : null;

  const stop = useCallback((status = 'dismissed') => setState((current) => ({ ...current, status })), []);

  const goTo = useCallback(
    (index, { go } = {}) => {
      if (index >= STEPS.length) {
        setState({ status: 'done', index: 0 });
        return;
      }
      const target = Math.max(0, index);
      setState({ status: 'running', index: target });
      if (go && !samePath(pathname, go)) navigate(go);
    },
    [navigate, pathname],
  );

  const start = useCallback(() => {
    setState({ status: 'running', index: 0 });
    if (!samePath(pathname, ROUTES.home)) navigate(ROUTES.home);
  }, [navigate, pathname]);

  const next = useCallback(() => {
    if (!step) return;
    goTo(state.index + 1, { go: step.go });
  }, [goTo, state.index, step]);

  const back = useCallback(() => {
    if (state.index === 0) return;
    const previous = STEPS[state.index - 1];
    goTo(state.index - 1, { go: samePath(pathname, previous.page) ? undefined : previous.resume || previous.page });
  }, [goTo, pathname, state.index]);

  // A step that waits for a page to open moves on by itself when the page opens.
  useEffect(() => {
    if (!step || !step.advance || typeof step.advance !== 'object') return;
    if (samePath(pathname, step.advance.route)) goTo(state.index + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, state.index, state.status]);

  const value = useMemo(
    () => ({ status: state.status, index: state.index, total: STEPS.length, step, start, next, back, stop, goTo }),
    [state, step, start, next, back, stop, goTo],
  );
  return <TourContext.Provider value={value}>{children}</TourContext.Provider>;
}

export function useTour() {
  return useContext(TourContext) || { status: 'done', index: 0, total: STEPS.length, step: null, start() {}, next() {}, back() {}, stop() {}, goTo() {} };
}

export { samePath };
