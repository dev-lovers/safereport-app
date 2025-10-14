import { useEffect, useRef } from 'react';
import { Linking } from 'react-native';

import { useAppContext } from '../app/AppContext';
import { usePublishEvent } from '../eventBus/EventBusContext';

export default function LocationFeedbackWatcher() {
  const publish = usePublishEvent();
  const { permissionStatus, lastLocError } = useAppContext();

  const shownForDeniedRef = useRef(false);

  useEffect(() => {
    if (permissionStatus === 'denied') {
      if (shownForDeniedRef.current) return;

      shownForDeniedRef.current = true;

      publish({
        type: 'dialog',
        title: 'Permissão de localização necessária',
        message: 'Ative a localização nas configurações para ver ocorrências próximas.',
        actions: [
          { label: 'Agora não' },
          { label: 'Abrir configurações', onPress: () => Linking.openSettings() },
        ],
      });
    } else {
      shownForDeniedRef.current = false;
    }
  }, [permissionStatus, publish]);

  useEffect(() => {
    if (!lastLocError) return;

    if (lastLocError.code === 'UNAVAILABLE') {
      publish({ type: 'toast', message: 'Não foi possível acompanhar sua localização.' });
    } else if (lastLocError.code === 'UNKNOWN') {
      publish({ type: 'toast', message: 'Falha ao obter sua localização.' });
    }
  }, [lastLocError, publish]);

  return null;
}
