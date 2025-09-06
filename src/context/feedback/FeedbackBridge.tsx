import { useCallback, useEffect, useRef } from 'react';

import { useEventBusContext } from '../eventBus/EventBusContext';
import type { BusEvent } from '../types';
import { useFeedbackContext } from './FeedbackContext';

export default function FeedbackBridge() {
  const { subscribe } = useEventBusContext();
  const { toast, notify } = useFeedbackContext();

  const lastKeyRef = useRef<string | null>(null);
  const clearRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const onEvent = useCallback(
    (e: BusEvent) => {
      const key =
        e.type === 'toast'
          ? `t:${e.message}:${e.duration ?? ''}:${e.action?.label ?? ''}`
          : `d:${e.title ?? ''}:${e.message}:${e.actions?.map(a => a.label).join('|') ?? ''}`;

      if (lastKeyRef.current === key) return;
      lastKeyRef.current = key;

      if (clearRef.current) clearTimeout(clearRef.current);
      clearRef.current = setTimeout(() => {
        lastKeyRef.current = null;
      }, 1000);

      if (e.type === 'toast') {
        toast({ message: e.message, duration: e.duration, action: e.action });
      } else {
        notify({ title: e.title ?? '', message: e.message, actions: e.actions });
      }
    },
    [toast, notify],
  );

  useEffect(() => subscribe(onEvent), [subscribe, onEvent]);

  useEffect(
    () => () => {
      if (clearRef.current) clearTimeout(clearRef.current);
    },
    [],
  );

  return null;
}
