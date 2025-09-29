import { useAppContext, useDirectionsContext, usePlacesContext } from '@context';
import { Place } from '@types';
import { useCallback } from 'react';

export type ResetMode = 'preserve-user' | 'clear-all';

export function useRouteFlow() {
  const { userLocation } = useAppContext();
  const { isActive, hasDraft, end, clearDraft } = useDirectionsContext();
  const { setOrigin, setDestination } = usePlacesContext();

  const buildUserPlace = useCallback((): Place | null => {
    if (!userLocation) return null;
    return {
      id: 'user-location',
      address: '',
      description: 'Seu Local',
      latitude: userLocation.latitude,
      longitude: userLocation.longitude,
    };
  }, [userLocation]);

  const resetSelection = useCallback(
    (mode: ResetMode = 'preserve-user') => {
      if (mode === 'clear-all') {
        setOrigin(null);
        setDestination(null);
        return;
      }
      setDestination(null);
      const me = buildUserPlace();
      if (me) setOrigin(me);
    },
    [buildUserPlace, setOrigin, setDestination],
  );

  const endFlow = useCallback(
    (mode: ResetMode = 'preserve-user') => {
      end();

      resetSelection(mode);
    },
    [end, resetSelection],
  );

  const clearDraftIfCancelledOnFocus = useCallback(
    (confirmStart?: boolean) => {
      return () => {
        const cancelled = !isActive && !confirmStart;
        if (cancelled && hasDraft) {
          clearDraft();
        }
      };
    },
    [isActive, hasDraft, clearDraft],
  );

  return { endFlow, resetSelection, clearDraftIfCancelledOnFocus };
}
