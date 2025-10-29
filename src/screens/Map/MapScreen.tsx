import { OccurrenceMarker, OccurrenceModal } from '@components';
import { useAppContext, useDirectionsContext, usePublishEvent } from '@contexts';
import { useRouteDeviation, useRouteFlow } from '@hooks';
import { MapStackScreenProps } from '@navigation/tabs/MapStack';
import { useFocusEffect } from '@react-navigation/native';
import { getOccurrencesData } from '@services';
import type { ApiError } from '@services/api/http';
import { Occurrence, Place } from '@types';
import * as Device from 'expo-device';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import MapView, {
  Marker,
  Polyline,
  PROVIDER_GOOGLE,
  type LatLng,
  type Region,
} from 'react-native-maps';
import {
  ActivityIndicator,
  Appbar,
  Button,
  Card,
  IconButton,
  Modal,
  Portal,
  Text,
  useTheme,
} from 'react-native-paper';

const DEFAULT_DELTAS = { latitudeDelta: 0.08, longitudeDelta: 0.08 };
const FIT_PADDING = { top: 100, right: 60, bottom: 220, left: 60 };

const FALLBACK_REGION: Region = {
  latitude: -14.235004,
  longitude: -51.92528,
  latitudeDelta: 25,
  longitudeDelta: 25,
};

function clamp(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v));
}

function fmtDistance(m?: number) {
  if (!m && m !== 0) return '';
  if (m < 1000) return `${Math.round(m)} m`;
  return `${(m / 1000).toFixed(1)} km`;
}

function fmtDuration(s?: number) {
  if (!s && s !== 0) return '';
  const min = Math.round(s / 60);
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const rm = min % 60;
  return `${h} h ${rm} min`;
}

type Props = MapStackScreenProps<'MapScreen'>;

export default function MapScreen({ navigation, route }: Props) {
  const { colors } = useTheme();

  const { userLocation, permissionStatus, lastLocError, fetchUserLocation } = useAppContext();

  const {
    draft,
    active,
    status,
    lastError,
    startFromDraft,
    recalculate,
    recalculateFrom,
    isActive,
  } = useDirectionsContext();

  const publish = usePublishEvent();
  const { endFlow, clearDraftIfCancelledOnFocus } = useRouteFlow();

  const mapRef = useRef<MapView>(null);
  const didCenterOnce = useRef(false);
  const suppressDirty = useRef(false);
  const seqRef = useRef(0);
  const didFetchOnMount = useRef(false);
  const mountedRef = useRef(true);
  const userLocRef = useRef(userLocation);

  const [occurrences, setOccurrences] = useState<Occurrence[]>([]);
  const [markersLoading, setMarkersLoading] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const [selectedOccurrence, setSelectedOccurrence] = useState<Occurrence | null>(null);
  const [currentRegion, setCurrentRegion] = useState<Region>(FALLBACK_REGION);
  const [currentCam, setCurrentCam] = useState<Region | null>(null);
  const [shouldShowZoomControls, setShouldShowZoomControls] = useState(false);
  const [showConfirm, setShowConfirm] = useState<boolean>(false);

  const origin = draft.origin;
  const destination = draft.destination;
  const activeOrigin = active?.origin ?? null;
  const activeDestination = active?.destination ?? null;
  const showActive = isActive;
  const hasDraftEnds = Boolean(draft.origin || draft.destination);
  const showDraftSelection = !isActive && hasDraftEnds;
  const confirmStartParam = route.params?.confirmStart === true;
  const hasBothEnds = Boolean(origin && destination);

  const region: Region = useMemo(() => {
    if (userLocation) {
      return {
        latitude: userLocation.latitude,
        longitude: userLocation.longitude,
        ...DEFAULT_DELTAS,
      };
    }
    return FALLBACK_REGION;
  }, [userLocation?.latitude, userLocation?.longitude]);

  const initialRegion: Region = userLocation ? region : FALLBACK_REGION;

  useEffect(() => {
    userLocRef.current = userLocation;
  }, [userLocation]);

  const fetchOccurrences = useCallback(async () => {
    const loc = userLocRef.current;
    if (!loc) return;

    const { latitude, longitude } = loc;

    const isValid =
      Number.isFinite(latitude) &&
      Number.isFinite(longitude) &&
      latitude >= -90 &&
      latitude <= 90 &&
      longitude >= -180 &&
      longitude <= 180;

    if (!isValid) {
      if (__DEV__) {
        console.warn('[occurrences] invalid coords', { latitude, longitude });
      }
      return;
    }

    const mySeq = ++seqRef.current;
    setMarkersLoading(true);

    try {
      const data = await getOccurrencesData(latitude, longitude, {
        timeout: 20000,
      });

      if (!mountedRef.current || mySeq !== seqRef.current) return;

      setOccurrences(data);

      publish({
        type: 'toast',
        message:
          data.length === 0
            ? 'Nenhuma ocorrência recente no momento.'
            : 'Ocorrências atualizadas com sucesso.',
      });
    } catch (err) {
      if (!mountedRef.current || mySeq !== seqRef.current) return;

      const apiErr = err as ApiError;

      if (__DEV__) {
        console.warn('[occurrences] error', {
          message: apiErr.message,
          status: apiErr.status,
          code: apiErr.code,
          endpoint: apiErr.endpoint,
          details: apiErr.details,
        });
      }

      publish({
        type: 'dialog',
        title: 'Não foi possível carregar as ocorrências',
        message: 'Algo deu errado. Por favor, tente novamente.',
        actions: [{ label: 'Tentar novamente', onPress: fetchOccurrences }],
      });
    } finally {
      if (mountedRef.current && mySeq === seqRef.current) {
        setMarkersLoading(false);
      }
    }
  }, [publish]);

  const coordsOf = useCallback(
    (p: Place): LatLng => ({ latitude: p.latitude, longitude: p.longitude }),
    [],
  );

  const fitToRoute = useCallback((coords: LatLng[]) => {
    if (!mapRef.current || !coords?.length) return;
    suppressDirty.current = true;
    mapRef.current.fitToCoordinates(coords, {
      edgePadding: FIT_PADDING,
      animated: true,
    });
  }, []);

  const handleFetchOccurrences = useCallback(async () => {
    if (permissionStatus === 'denied') {
      publish({ type: 'toast', message: 'Permissão de localização negada.' });
      return;
    }

    if (!userLocRef.current) {
      await fetchUserLocation();
    }

    const latest = userLocRef.current;
    if (!latest) {
      publish({ type: 'toast', message: 'Não foi possível obter sua localização.' });
      return;
    }

    const nextRegion: Region = {
      latitude: latest.latitude,
      longitude: latest.longitude,
      ...DEFAULT_DELTAS,
    };

    if (mapRef.current) {
      suppressDirty.current = true;
      mapRef.current.animateToRegion(nextRegion, 800);
      setCurrentCam(nextRegion);
      setCurrentRegion(nextRegion);
    }

    fetchOccurrences();
  }, [permissionStatus, fetchUserLocation, fetchOccurrences, publish]);

  const handleZoom = useCallback(
    (step: 1 | -1) => {
      if (!mapRef.current) return;
      const base = currentCam ?? currentRegion;
      const factor = step > 0 ? 0.5 : 2;

      const next: Region = {
        ...base,
        latitudeDelta: clamp(base.latitudeDelta * factor, 0.002, 50),
        longitudeDelta: clamp(base.longitudeDelta * factor, 0.002, 50),
      };

      suppressDirty.current = true;
      mapRef.current.animateToRegion(next, 250);
      setCurrentCam(next);
      setCurrentRegion(next);
    },
    [currentCam, currentRegion],
  );

  const handleConfirmStart = useCallback(async () => {
    setShowConfirm(false);
    navigation.setParams({ confirmStart: undefined });
    await startFromDraft();
  }, [startFromDraft, navigation]);

  const handleCancelStart = useCallback(() => {
    setShowConfirm(false);
    navigation.setParams({ confirmStart: undefined });
  }, [navigation]);

  const handleRecalculate = useCallback(async () => {
    await recalculate();
  }, [recalculate]);

  const handleEndRoute = useCallback(() => {
    publish({ type: 'toast', message: 'Navegação encerrada.' });
    endFlow('preserve-user');
  }, [endFlow, publish]);

  useEffect(() => {
    const isNative = Platform.OS === 'ios' || Platform.OS === 'android';
    const isEmulator = isNative && !Device.isDevice;
    setShouldShowZoomControls(isEmulator);
  }, []);

  useEffect(() => {
    setCurrentRegion(initialRegion);
  }, [initialRegion.latitude, initialRegion.longitude]);

  useEffect(() => {
    if (mapRef.current && userLocation && mapReady && !didCenterOnce.current) {
      suppressDirty.current = true;
      mapRef.current.animateToRegion(region, 1000);
      didCenterOnce.current = true;
    }
  }, [mapReady, region, userLocation]);

  useEffect(() => {
    if (!mapReady || !userLocation || didFetchOnMount.current) return;
    fetchOccurrences();
    didFetchOnMount.current = true;
  }, [mapReady, userLocation, fetchOccurrences]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!mapReady || !mapRef.current) return;
    if (active) return;

    if (origin && destination) {
      suppressDirty.current = true;
      mapRef.current.fitToCoordinates([coordsOf(origin), coordsOf(destination)], {
        edgePadding: FIT_PADDING,
        animated: true,
      });
    } else if (origin || destination) {
      const p = origin ?? destination!;
      suppressDirty.current = true;
      mapRef.current.animateToRegion(
        {
          latitude: p.latitude,
          longitude: p.longitude,
          latitudeDelta: 0.02,
          longitudeDelta: 0.02,
        },
        800,
      );
    }
  }, [mapReady, active, origin, destination, coordsOf]);

  useEffect(() => {
    if (confirmStartParam && hasBothEnds) {
      setShowConfirm(true);
    }
  }, [confirmStartParam, hasBothEnds]);

  useEffect(() => {
    if (!lastLocError) return;
    publish({
      type: 'toast',
      message: lastLocError.message || 'Falha ao obter sua localização.',
    });
  }, [lastLocError, publish]);

  useEffect(() => {
    if (lastError) {
      publish({ type: 'toast', message: String(lastError) });
    }
  }, [lastError, publish]);

  useEffect(() => {
    if (active?.coords?.length) {
      fitToRoute(active.coords);
    }
  }, [active, fitToRoute]);

  useRouteDeviation({
    isActive,
    routeCoords: active?.coords,
    userLocation,
    status,
    onRecalculateFrom: recalculateFrom,
    deviationMeters: 90,
    minIntervalMs: 15000,
    periodicRefreshMs: 90000,
  });

  useFocusEffect(clearDraftIfCancelledOnFocus(route.params?.confirmStart));

  const routeMarkers = useMemo(() => {
    if (!origin && !destination) return null;
    return (
      <>
        {origin && (
          <Marker
            identifier="origin"
            coordinate={{ latitude: origin.latitude, longitude: origin.longitude }}
            title={origin.description || 'Origem'}
            description={origin.address}
          />
        )}
        {destination && (
          <Marker
            identifier="destination"
            coordinate={{
              latitude: destination.latitude,
              longitude: destination.longitude,
            }}
            title={destination.description || 'Destino'}
            description={destination.address}
          />
        )}
      </>
    );
  }, [origin, destination]);

  const routePolyline = useMemo(() => {
    if (!active || !active.coords?.length) return null;
    return <Polyline coordinates={active.coords} strokeWidth={4} strokeColor={colors.primary} />;
  }, [active, colors.primary]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Appbar.Header mode="center-aligned" style={{ backgroundColor: colors.primary }}>
        <Appbar.Content
          title="Mapa de Ocorrências"
          titleStyle={{ textAlign: 'center', color: colors.onPrimary }}
        />
      </Appbar.Header>
      <View style={styles.mapContainer}>
        <MapView
          ref={mapRef}
          provider={PROVIDER_GOOGLE}
          initialRegion={initialRegion}
          showsUserLocation={permissionStatus === 'granted'}
          showsMyLocationButton={false}
          toolbarEnabled={false}
          zoomEnabled
          zoomControlEnabled={false}
          onMapReady={() => setMapReady(true)}
          onRegionChangeComplete={r => {
            setCurrentRegion(r);
            setCurrentCam(r);
            if (suppressDirty.current) {
              suppressDirty.current = false;
            }
          }}
          style={styles.map}
        >
          {occurrences.map(occurrence => (
            <OccurrenceMarker
              key={String(occurrence.id)}
              occurrence={occurrence}
              onPress={() => setSelectedOccurrence(occurrence)}
            />
          ))}
          {showDraftSelection && routeMarkers}
          {showActive && activeOrigin && (
            <Marker
              identifier="active-origin"
              coordinate={{
                latitude: activeOrigin.latitude,
                longitude: activeOrigin.longitude,
              }}
              title={activeOrigin.description || 'Origem'}
              description={activeOrigin.address}
            />
          )}
          {showActive && activeDestination && (
            <Marker
              identifier="active-destination"
              coordinate={{
                latitude: activeDestination.latitude,
                longitude: activeDestination.longitude,
              }}
              title={activeDestination.description || 'Destino'}
              description={activeDestination.address}
            />
          )}
          {routePolyline}
        </MapView>
        {markersLoading && permissionStatus !== 'denied' && (
          <View pointerEvents="none" style={styles.occurrencesLoadingOverlay}>
            <Card
              mode="elevated"
              style={styles.occurrencesLoadingCard}
              accessible
              accessibilityRole="progressbar"
              accessibilityLabel="Carregando ocorrências"
            >
              <ActivityIndicator animating color={colors.primary} />
              <Text variant="bodyMedium" style={{ marginLeft: 8, color: colors.onSurface }}>
                Carregando ocorrências…
              </Text>
            </Card>
          </View>
        )}
        {status === 'calculating' && (
          <View
            pointerEvents="none"
            style={[styles.routeLoadingOverlay, { top: markersLoading ? 85 : 12 }]}
          >
            <Card
              mode="elevated"
              style={styles.routeLoadingCard}
              accessible
              accessibilityRole="progressbar"
              accessibilityLabel={active ? 'Recalculando rota' : 'Calculando rota'}
            >
              <ActivityIndicator animating color={colors.primary} />
              <Text variant="bodyMedium" style={{ marginLeft: 8, color: colors.onSurface }}>
                {active ? 'Recalculando rota…' : 'Calculando rota…'}
              </Text>
            </Card>
          </View>
        )}
        <View pointerEvents="box-none" style={styles.zoomRailWrapper}>
          <Card
            style={[
              styles.zoomRail,
              {
                backgroundColor: colors.elevation?.level2 ?? colors.surface,
              },
            ]}
            elevation={2}
          >
            <Card.Content
              style={{
                paddingVertical: 0,
                paddingHorizontal: 0,
                alignItems: 'center',
              }}
            >
              <IconButton
                mode="contained"
                icon="crosshairs-gps"
                iconColor={colors.onPrimary}
                containerColor={colors.primary}
                disabled={permissionStatus === 'denied'}
                onPress={async () => {
                  await fetchUserLocation();
                  const latest = userLocRef.current ?? userLocation;
                  if (!latest || !mapRef.current) return;

                  const nextRegion: Region = {
                    latitude: latest.latitude,
                    longitude: latest.longitude,
                    ...DEFAULT_DELTAS,
                  };

                  suppressDirty.current = true;
                  mapRef.current.animateToRegion(nextRegion, 800);
                  setCurrentCam(nextRegion);
                  setCurrentRegion(nextRegion);
                }}
                accessibilityLabel="Centralizar no meu local"
              />
              <IconButton
                mode="contained"
                icon="directions"
                iconColor={colors.onPrimary}
                containerColor={colors.primary}
                disabled={permissionStatus === 'denied'}
                onPress={() => navigation.navigate('DirectionsScreen')}
                accessibilityLabel="Abrir rotas"
              />
              <IconButton
                mode="contained"
                icon="map-search"
                iconColor={colors.onPrimary}
                containerColor={colors.primary}
                disabled={markersLoading || !mapReady || permissionStatus === 'denied'}
                onPress={handleFetchOccurrences}
                accessibilityLabel="Atualizar ocorrências"
              />
              {shouldShowZoomControls && (
                <>
                  <IconButton
                    mode="contained"
                    size={22}
                    icon="plus"
                    iconColor={colors.onPrimary}
                    containerColor={colors.primary}
                    onPress={() => handleZoom(1)}
                    accessibilityLabel="Aproximar"
                  />
                  <IconButton
                    mode="contained"
                    size={22}
                    icon="minus"
                    iconColor={colors.onPrimary}
                    containerColor={colors.primary}
                    onPress={() => handleZoom(-1)}
                    accessibilityLabel="Afastar"
                  />
                </>
              )}
            </Card.Content>
          </Card>
        </View>
      </View>
      <Portal>
        <Modal
          visible={!!selectedOccurrence}
          onDismiss={() => setSelectedOccurrence(null)}
          contentContainerStyle={styles.modal}
        >
          {selectedOccurrence && <OccurrenceModal occurrence={selectedOccurrence} />}
        </Modal>
      </Portal>
      {!!active && (
        <View pointerEvents="box-none" style={styles.navPanel}>
          <Card
            style={{
              backgroundColor: colors.elevation?.level2 ?? colors.surface,
            }}
          >
            <Card.Content>
              <Text variant="titleMedium" style={{ marginBottom: 4, color: colors.onSurface }}>
                Navegação
              </Text>

              <Text style={{ marginBottom: 8, color: colors.onSurface }}>
                {fmtDistance(active?.distanceMeters)} • {fmtDuration(active?.durationSeconds)}
              </Text>

              <View
                style={{
                  flexDirection: 'row',
                  gap: 8,
                  justifyContent: 'flex-end',
                }}
              >
                <Button
                  onPress={handleRecalculate}
                  loading={status === 'calculating'}
                  disabled={status === 'calculating'}
                >
                  Recalcular
                </Button>
                <Button
                  mode="contained"
                  onPress={handleEndRoute}
                  disabled={status === 'calculating'}
                >
                  Encerrar
                </Button>
              </View>
            </Card.Content>
          </Card>
        </View>
      )}
      <Portal>
        <Modal
          visible={showConfirm}
          onDismiss={handleCancelStart}
          contentContainerStyle={[
            styles.confirm,
            {
              backgroundColor: colors.elevation?.level2 ?? colors.surface,
            },
          ]}
        >
          <Text
            variant="titleMedium"
            style={{
              color: colors.onSurface,
              textAlign: 'center',
              marginBottom: 8,
            }}
          >
            Confirmar início da rota
          </Text>
          <Text
            variant="titleSmall"
            style={{
              color: colors.onSurfaceVariant,
              textAlign: 'center',
            }}
          >
            Você tem origem e destino definidos. Deseja iniciar a navegação?
          </Text>
          <View
            style={{
              flexDirection: 'row',
              gap: 8,
              marginTop: 16,
              justifyContent: 'flex-end',
            }}
          >
            <Button onPress={handleCancelStart}>Cancelar</Button>
            <Button mode="contained" onPress={handleConfirmStart}>
              Iniciar
            </Button>
          </View>
        </Modal>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  mapContainer: { flex: 1, position: 'relative' },
  map: { flex: 1 },
  zoomRailWrapper: {
    position: 'absolute',
    right: 12,
    top: '30%',
    zIndex: 3,
  },
  zoomRail: {
    borderRadius: 12,
    overflow: 'hidden',
    width: 50,
  },
  occurrencesLoadingOverlay: {
    position: 'absolute',
    top: 12,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 4,
  },
  occurrencesLoadingCard: {
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  modal: {
    padding: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  routeLoadingOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 5,
  },
  routeLoadingCard: {
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  navPanel: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 24,
    borderRadius: 12,
    zIndex: 2,
    elevation: 2,
  },
  confirm: {
    marginHorizontal: 20,
    padding: 16,
    borderRadius: 12,
  },
});
