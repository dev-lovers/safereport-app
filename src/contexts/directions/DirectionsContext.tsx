import { fetchRouteGoogle } from '@services';
import { ActiveRoute, DirectionsContextData, DraftRoute, Place, type RouteStatus } from '@types';
import React, { createContext, useCallback, useContext, useMemo, useReducer, useRef } from 'react';

const initialState: {
  draft: DraftRoute;
  active: ActiveRoute | null;
  status: RouteStatus;
  lastError: string | null;
} = {
  draft: {},
  active: null,
  status: 'idle',
  lastError: null,
};

type Action =
  | { type: 'SET_DRAFT'; patch: Partial<DraftRoute> }
  | { type: 'CLEAR_DRAFT' }
  | { type: 'CALCULATING' }
  | { type: 'STARTED'; active: ActiveRoute }
  | { type: 'SET_ERROR'; message: string | null }
  | { type: 'END' };

function reducer(state: typeof initialState, action: Action): typeof initialState {
  switch (action.type) {
    case 'SET_DRAFT': {
      const nextDraft = { ...state.draft, ...action.patch } as DraftRoute;
      const hasSomething = Boolean(
        nextDraft.origin || nextDraft.destination || nextDraft.travelMode,
      );
      const nextStatus: RouteStatus = hasSomething ? 'draft' : state.active ? 'active' : 'idle';
      return { ...state, draft: nextDraft, status: nextStatus, lastError: null };
    }
    case 'CLEAR_DRAFT':
      return { ...state, draft: {}, status: state.active ? 'active' : 'idle' };
    case 'CALCULATING':
      return { ...state, status: 'calculating', lastError: null };
    case 'STARTED':
      return { ...state, active: action.active, status: 'active', lastError: null };
    case 'SET_ERROR':
      return { ...state, lastError: action.message };
    case 'END':
      return { ...state, active: null, draft: {}, status: 'idle', lastError: null };
    default:
      return state;
  }
}

const DirectionsContext = createContext<DirectionsContextData | null>(null);

export const DirectionsProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [state, dispatch] = useReducer(reducer, initialState);

  const inFlight = useRef<AbortController | null>(null);
  const seq = useRef(0);

  const setDraft = useCallback((patch: Partial<DraftRoute>) => {
    dispatch({ type: 'SET_DRAFT', patch });
  }, []);

  const clearDraft = useCallback(() => {
    dispatch({ type: 'CLEAR_DRAFT' });
  }, []);

  const end = useCallback(() => {
    inFlight.current?.abort();
    inFlight.current = null;
    dispatch({ type: 'END' });
  }, []);

  const calculate = useCallback(
    async (origin: Place, destination: Place, travelMode: DraftRoute['travelMode']) => {
      inFlight.current?.abort();
      const controller = new AbortController();
      inFlight.current = controller;
      const mySeq = ++seq.current;
      dispatch({ type: 'CALCULATING' });

      try {
        const result = await fetchRouteGoogle({
          origin,
          destination,
          travelMode: travelMode ?? 'car',
          signal: controller.signal,
          // Opcional: poderíamos passar ocorrências aqui se você já as tiver na memória
          // occurrences,
          risk: {
            enabled: true,
            sigmaMeters: 180,
            influenceRadiusMeters: 600,
            sampleEveryMeters: 80,
            durationWeight: 1,
            riskWeight: 1.2,
            occurrenceSamplePoints: 5,
          },
        });

        if (mySeq !== seq.current) return;

        const active: ActiveRoute = {
          origin,
          destination,
          travelMode: travelMode ?? 'car',
          coords: result.coords,
          distanceMeters: result.distanceMeters,
          durationSeconds: result.durationSeconds,
        };

        dispatch({ type: 'STARTED', active });
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
        dispatch({
          type: 'SET_ERROR',
          message: err?.message ?? 'Falha ao calcular rota (Google Directions).',
        });
      } finally {
        if (inFlight.current === controller) inFlight.current = null;
      }
    },
    [],
  );

  const startFromDraft = useCallback(async () => {
    const { origin, destination } = state.draft;
    const travelMode = state.draft.travelMode ?? 'car';
    if (!origin || !destination) return;
    await calculate(origin, destination, travelMode);
  }, [state.draft, calculate]);

  const recalculate = useCallback(async () => {
    const { active } = state;
    if (!active) return;
    await calculate(active.origin, active.destination, active.travelMode);
  }, [state, calculate]);

  const recalculateFrom = useCallback(
    async (originOverride: Place) => {
      const { active } = state;
      if (!active) return;
      await calculate(originOverride, active.destination, active.travelMode);
    },
    [state, calculate],
  );

  const hasDraft = Boolean(state.draft.origin || state.draft.destination || state.draft.travelMode);
  const hasBothEnds = Boolean(state.draft.origin && state.draft.destination);
  const isActive = state.status === 'active';
  const isCalculating = state.status === 'calculating';

  const value = useMemo<DirectionsContextData>(
    () => ({
      draft: state.draft,
      active: state.active,
      status: state.status,
      lastError: state.lastError,
      setDraft,
      clearDraft,
      startFromDraft,
      recalculate,
      recalculateFrom,
      end,
      hasDraft,
      hasBothEnds,
      isActive,
      isCalculating,
    }),
    [
      state.draft,
      state.active,
      state.status,
      state.lastError,
      setDraft,
      clearDraft,
      startFromDraft,
      recalculate,
      recalculateFrom,
      end,
      hasDraft,
      hasBothEnds,
      isActive,
      isCalculating,
    ],
  );

  return <DirectionsContext.Provider value={value}>{children}</DirectionsContext.Provider>;
};

export function useDirectionsContext() {
  const ctx = useContext(DirectionsContext);

  if (!ctx) throw new Error('useDirectionsContext deve ser usado dentro do DirectionsProvider');

  return ctx;
}
