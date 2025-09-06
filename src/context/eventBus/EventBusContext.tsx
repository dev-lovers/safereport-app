import React, { createContext, ReactNode, useCallback, useContext, useMemo, useRef } from 'react';

import type { BusEvent, EventBusContextData, Handler } from '../types';

const EventBusContext = createContext<EventBusContextData | null>(null);

export function EventBusProvider({ children }: { children: ReactNode }) {
  const listenersRef = useRef<Set<Handler>>(new Set());

  const publish = useCallback<EventBusContextData['publish']>((e: BusEvent) => {
    const snapshot = Array.from(listenersRef.current);
    for (const fn of snapshot) {
      try {
        fn(e);
      } catch (err) {
        if (__DEV__) console.error('[EventBus] handler error for', e, err);
      }
    }
  }, []);

  const subscribe = useCallback<EventBusContextData['subscribe']>(h => {
    listenersRef.current.add(h);
    return () => {
      listenersRef.current.delete(h);
    };
  }, []);

  const value = useMemo<EventBusContextData>(() => ({ publish, subscribe }), [publish, subscribe]);
  return <EventBusContext.Provider value={value}>{children}</EventBusContext.Provider>;
}

export function useEventBusContext() {
  const ctx = useContext(EventBusContext);
  if (!ctx) throw new Error('useEventBusContext deve ser usado dentro de um EventBusProvider.');
  return ctx;
}

export function usePublishEvent() {
  return useEventBusContext().publish;
}

export function useSubscribeEvent() {
  return useEventBusContext().subscribe;
}
