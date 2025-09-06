import { useEffect } from 'react';
import { Linking } from 'react-native';

import { useAppContext } from '../app/AppContext';
import { usePublishEvent } from '../eventBus/EventBusContext';

export default function LocationFeedbackWatcher() {
  const { permissionStatus, lastLocError, fetchUserLocation } = useAppContext();
  const publish = usePublishEvent();

  useEffect(() => {
    if (permissionStatus === 'denied') {
      publish({
        type: 'dialog',
        title: 'Permissão de localização necessária',
        message: 'Ative a localização nas configurações para ver ocorrências próximas.',
        actions: [
          { label: 'Agora não' },
          { label: 'Abrir configurações', onPress: () => Linking.openSettings() },
        ],
      });
      return;
    }

    if (!lastLocError) return;

    if (lastLocError.code === 'UNAVAILABLE') {
      publish({ type: 'toast', message: lastLocError.message });
    } else if (lastLocError.code === 'UNKNOWN') {
      publish({
        type: 'dialog',
        title: 'Falha ao obter localização',
        message: lastLocError.message,
        actions: [{ label: 'Tentar novamente', onPress: () => void fetchUserLocation() }],
      });
    }
  }, [permissionStatus, lastLocError, publish, fetchUserLocation]);

  return null;
}
