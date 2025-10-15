import { Occurrence } from '@types';
import React from 'react';
import { Marker } from 'react-native-maps';

// Mapeamento por ID estável de contextInfo.mainReason.id -> asset estático
const MARKER_BY_REASON_ID: Record<string, any> = {
  // Disputa
  'a00fa7af-e091-46c1-8dc7-b8b60a144a9c': require('@assets/images/markers/dispute.png'),
  // Homicidio/Tentativa
  'baa3b299-67ad-41d2-aaf0-23ec8288cadb': require('@assets/images/markers/homicide.png'),
  // Ação policial
  '86b1d37b-f955-4015-9d63-3c210a845e5e': require('@assets/images/markers/police_action.png'),
  // Tentativa/Roubo
  '96992524-ebf7-4008-a999-81a179a91918': require('@assets/images/markers/attempted_robbery.png'),
  // Não identificado
  '6f855e33-1b82-446d-873f-9a6dc2a843f8': require('@assets/images/markers/default.png'),
  // Tiros a esmo
  '35befd16-552d-459c-8e27-44a98c81658d': require('@assets/images/markers/random_shooting.png'),
  // Operação policial
  'b70c8ccc-3c64-4189-8381-66b810a9797d': require('@assets/images/markers/police_operation.png'),
  // Briga
  '49265966-3f99-423f-a920-25ffbd264a37': require('@assets/images/markers/fight.png'),
  // Disparo Acidental
  'f264a970-ebc2-4008-b0d4-20c07048256b': require('@assets/images/markers/accidental_discharge.png'),
  // Ataque a civis
  '43db6ba9-08bd-4f5c-b547-3135e6e67f32': require('@assets/images/markers/homicide.png'),
  // Tortura
  '242491ba-4b43-4187-aa36-58b26f418f67': require('@assets/images/markers/torture.png'),

  // Fallback
  default: require('@assets/images/markers/default.png'),
};

const getMarkerSource = (occurrence: Occurrence) => {
  const id = occurrence?.contextInfo?.mainReason?.id;
  return (id && MARKER_BY_REASON_ID[id]) || MARKER_BY_REASON_ID.default;
};

export function OccurrenceMarker({
  occurrence,
  onPress,
}: {
  occurrence: Occurrence;
  onPress: () => void;
}) {
  return (
    <Marker
      coordinate={{
        latitude: Number(occurrence.latitude),
        longitude: Number(occurrence.longitude),
      }}
      onPress={onPress}
      anchor={{ x: 0.5, y: 1 }}
      image={getMarkerSource(occurrence)}
    />
  );
}
