import { type BusEvent, EventBusContextData, type Handler } from '@types';
import React, { createContext, ReactNode, useCallback, useContext, useMemo, useRef } from 'react';

const EventBusContext = createContext<EventBusContextData | null>(null);

export function EventBusProvider({ children }: { children: ReactNode }) {
  const listenersRef = useRef<Set<Handler>>(new Set());
  const bufferRef = useRef<BusEvent[] | null>([]);

  const publish = useCallback<EventBusContextData['publish']>((e: BusEvent) => {
    const hasSubscribers = listenersRef.current.size > 0;
    if (!hasSubscribers && bufferRef.current) {
      bufferRef.current.push(e);
      return;
    }
    const snapshot = Array.from(listenersRef.current);
    for (const fn of snapshot) {
      try {
        fn(e);
      } catch (err) {
        if (__DEV__) console.error('[EventBus] handler error for', e, err);
      }
    }
  }, []);

  const subscribe = useCallback<EventBusContextData['subscribe']>(
    h => {
      listenersRef.current.add(h);

      if (bufferRef.current && listenersRef.current.size === 1) {
        const pending = bufferRef.current;
        bufferRef.current = null;
        pending.forEach(ev => publish(ev));
      }
      return () => {
        listenersRef.current.delete(h);
      };
    },
    [publish],
  );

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
