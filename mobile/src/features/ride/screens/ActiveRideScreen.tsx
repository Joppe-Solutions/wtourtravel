import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import MapView, {
  Marker,
  Polyline,
  PROVIDER_DEFAULT,
  PROVIDER_GOOGLE,
  UrlTile,
} from 'react-native-maps';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/base';
import { ArrowLeftIcon, HeroIcon, MapIcon } from '@/components/icons';
import { bookingsApi } from '@/services/api/endpoints';
import { driverCheckpointApi } from '@/services/api/driver-checkpoint-api';
import { mapApiBookingToRide } from '@/services/api/mappers';
import { useBrandColors } from '@/theme/brandStore';
import { radii, shadows, spacing } from '@theme';
import { Ride, RideEvent, RideStateName } from '@/types/domain';
import { isValidCoordinates } from '@/utils/geocoding';
import { openExternalNavigation } from '@/utils/linking';

import { RideCard } from '../components/RideCard';
import {
  buildActiveLegWaypoints,
  buildMapFocusCoords,
  buildMapRegion,
  buildRouteCoordinates,
  labelForServiceType,
  markerOpacityForRole,
  markerPinColor,
  markerRoleForStop,
  markerZIndexForRole,
  pickNextDestination,
} from '../helpers/mapHelpers';
import { useGeocodedRide } from '../hooks/useGeocodedRide';
import { NO_WAYPOINTS, useRoadRoutePolyline } from '../hooks/useRoadRoutePolyline';
import { useRideState } from '../hooks/useRideState';
import { RootStackParamList } from '@/navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'ActiveRide'>;

const BOTTOM_SHEET_MAX_HEIGHT = Math.round(Dimensions.get('window').height * 0.42);
const USE_OSM_TILES_ON_ANDROID = false;

export const ActiveRideScreen: React.FC<Props> = ({ navigation, route }) => {
  const { ride, state, timeline, loadRide, hydrateFromCheckpoints } = useRideState();
  const { ride: mapRide, resolving: resolvingCoords } = useGeocodedRide(ride);
  const brand = useBrandColors();
  const insets = useSafeAreaInsets();
  const mapRef = useRef<MapView>(null);
  const [loadingRide, setLoadingRide] = useState(false);
  const [bottomSheetHeight, setBottomSheetHeight] = useState(260);

  useEffect(() => {
    if (!ride) return;
    if (state === 'completed') {
      navigation.replace('RideCompleted', { rideId: ride.id, outcome: 'completed' });
    } else if (state === 'no_show_review') {
      navigation.replace('RideCompleted', { rideId: ride.id, outcome: 'no_show_review' });
    }
  }, [navigation, ride, state]);

  useEffect(() => {
    if (ride?.id === route.params.rideId) return;

    let cancelled = false;
    const fetchRide = async () => {
      setLoadingRide(true);
      try {
        const booking = await bookingsApi.show(Number(route.params.rideId));
        if (cancelled) return;
        loadRide(mapApiBookingToRide(booking));

        try {
          const checkpoints = await driverCheckpointApi.list(Number(route.params.rideId));
          if (!cancelled && checkpoints.length > 0) {
            hydrateFromCheckpoints(checkpoints);
          }
        } catch {
          // Corrida ainda não iniciada.
        }
      } catch {
        if (!cancelled) navigation.goBack();
      } finally {
        if (!cancelled) setLoadingRide(false);
      }
    };

    void fetchRide();
    return () => {
      cancelled = true;
    };
  }, [hydrateFromCheckpoints, loadRide, navigation, ride?.id, route.params.rideId]);

  const fullWaypoints = useMemo(() => buildRouteCoordinates(mapRide), [mapRide]);
  const activeLeg = useMemo(
    () => buildActiveLegWaypoints(mapRide, state, timeline),
    [mapRide, state, timeline],
  );
  const activeLegKey = useMemo(
    () =>
      `${state}|${activeLeg.mode}|${activeLeg.focusStopId ?? ''}|${activeLeg.waypoints
        .map((point) => `${point.latitude},${point.longitude}`)
        .join('|')}`,
    [activeLeg.focusStopId, activeLeg.mode, activeLeg.waypoints, state],
  );
  const shouldLoadFullRoute = activeLeg.mode === 'overview' || activeLeg.mode === 'navigate';
  const shouldLoadActiveLeg = activeLeg.waypoints.length >= 2;

  const { polyline: fullRoadPolyline, loading: loadingFullRoute } = useRoadRoutePolyline(
    shouldLoadFullRoute ? fullWaypoints : NO_WAYPOINTS,
  );
  const { polyline: activeRoadPolyline, loading: loadingActiveRoute } = useRoadRoutePolyline(
    shouldLoadActiveLeg ? activeLeg.waypoints : NO_WAYPOINTS,
  );

  const loadingRoadRoute =
    (shouldLoadFullRoute && loadingFullRoute) || (shouldLoadActiveLeg && loadingActiveRoute);

  const displayPolyline = useMemo(() => {
    if (activeLeg.mode === 'at_stop') return NO_WAYPOINTS;
    if (activeLeg.mode === 'navigate' && activeRoadPolyline.length >= 2) return activeRoadPolyline;
    if (fullRoadPolyline.length >= 2) return fullRoadPolyline;
    if (activeRoadPolyline.length >= 2) return activeRoadPolyline;
    return activeLeg.waypoints.length >= 2 ? activeLeg.waypoints : fullWaypoints;
  }, [
    activeLeg.mode,
    activeLeg.waypoints,
    activeRoadPolyline,
    fullRoadPolyline,
    fullWaypoints,
  ]);

  const displayPolylineKey = useMemo(() => {
    if (displayPolyline.length < 2) return '';
    const first = displayPolyline[0];
    const last = displayPolyline[displayPolyline.length - 1];
    return `${displayPolyline.length}:${first.latitude},${first.longitude}:${last.latitude},${last.longitude}`;
  }, [displayPolyline]);

  const backgroundPolyline = useMemo(() => {
    if (activeLeg.mode !== 'navigate' || fullRoadPolyline.length < 2) return NO_WAYPOINTS;
    if (
      activeRoadPolyline.length >= 2 &&
      activeLeg.waypoints.length === fullWaypoints.length &&
      fullWaypoints.length >= 2
    ) {
      return NO_WAYPOINTS;
    }
    return fullRoadPolyline;
  }, [
    activeLeg.mode,
    activeLeg.waypoints.length,
    activeRoadPolyline.length,
    fullRoadPolyline,
    fullWaypoints.length,
  ]);

  const focusCoords = useMemo(
    () => buildMapFocusCoords(activeLeg, displayPolyline, mapRide),
    [activeLeg, displayPolyline, mapRide],
  );

  const focusKey = useMemo(
    () => focusCoords.map((point) => `${point.latitude},${point.longitude}`).join('|'),
    [focusCoords],
  );

  const focusCoordsRef = useRef(focusCoords);
  focusCoordsRef.current = focusCoords;
  const activeLegModeRef = useRef(activeLeg.mode);
  activeLegModeRef.current = activeLeg.mode;

  const nextDestination = useMemo(
    () => pickNextDestination(mapRide, state, timeline),
    [mapRide, state, timeline],
  );
  const mapReady = !resolvingCoords && (focusCoords.length > 0 || fullWaypoints.some(isValidCoordinates));

  const fitMapToRoute = useCallback(() => {
    const valid = focusCoordsRef.current.filter(isValidCoordinates);
    if (!mapRef.current || valid.length === 0) return;

    if (valid.length === 1) {
      mapRef.current.animateToRegion(
        {
          latitude: valid[0].latitude,
          longitude: valid[0].longitude,
          latitudeDelta: activeLegModeRef.current === 'at_stop' ? 0.012 : 0.04,
          longitudeDelta: activeLegModeRef.current === 'at_stop' ? 0.012 : 0.04,
        },
        400,
      );
      return;
    }

    mapRef.current.fitToCoordinates(valid, {
      edgePadding: {
        top: insets.top + 64,
        right: 32,
        bottom: bottomSheetHeight + insets.bottom + 16,
        left: 32,
      },
      animated: true,
    });
  }, [bottomSheetHeight, insets.bottom, insets.top]);

  useEffect(() => {
    if (!mapReady || loadingRoadRoute) return;
    const timer = setTimeout(fitMapToRoute, 350);
    return () => clearTimeout(timer);
  }, [activeLegKey, displayPolylineKey, fitMapToRoute, focusKey, loadingRoadRoute, mapReady]);

  const handleOpenExternalNav = useCallback(async () => {
    if (!nextDestination) return;
    await openExternalNavigation({
      destination: nextDestination.coords,
      label: nextDestination.label,
      showChooser: true,
    });
  }, [nextDestination]);

  const handleOpenEvidence = useCallback(() => {
    if (!ride) return;
    const kind = state === 'evidence_dropoff' || state === 'arrived_dropoff' ? 'dropoff' : 'pickup';
    navigation.navigate('EvidenceCapture', { rideId: ride.id, kind });
  }, [navigation, ride, state]);

  const handleOpenNoShow = useCallback(() => {
    if (!ride) return;
    navigation.navigate('NoShow', { rideId: ride.id });
  }, [navigation, ride]);

  if (loadingRide || !ride || !mapRide) {
    return (
      <SafeAreaView style={[styles.fallback, { backgroundColor: brand.background }]}>
        <ActivityIndicator color={brand.primary} />
        <AppText variant="bodySm" color="textMuted">
          {loadingRide ? 'Carregando corrida…' : 'Nenhuma corrida ativa.'}
        </AppText>
      </SafeAreaView>
    );
  }

  const mapPaddingBottom = bottomSheetHeight + Math.max(insets.bottom, spacing.sm);

  return (
    <View style={styles.container}>
      <View style={styles.mapArea}>
        <MapView
          ref={mapRef}
          key={`ride-map-${mapRide.id}`}
          provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : PROVIDER_DEFAULT}
          style={styles.map}
          initialRegion={buildMapRegion(focusCoords.length > 0 ? focusCoords : fullWaypoints)}
          showsUserLocation
          showsMyLocationButton={false}
          showsCompass
          showsScale={Platform.OS === 'ios'}
          zoomEnabled
          zoomControlEnabled={false}
          rotateEnabled
          scrollEnabled
          pitchEnabled={false}
          toolbarEnabled={false}
          mapPadding={{
            top: insets.top + 56,
            right: 12,
            bottom: mapPaddingBottom,
            left: 12,
          }}
          onMapReady={fitMapToRoute}
        >
          {USE_OSM_TILES_ON_ANDROID && Platform.OS === 'android' ? (
            <UrlTile
              urlTemplate="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
              maximumZ={19}
              flipY={false}
              shouldReplaceMapContent
              zIndex={0}
            />
          ) : null}

          {renderStopMarkers(mapRide, state, timeline)}

          {backgroundPolyline.length > 1 ? (
            <Polyline
              coordinates={backgroundPolyline}
              strokeWidth={4}
              strokeColor="rgba(100, 116, 139, 0.45)"
              lineDashPattern={[8, 8]}
              zIndex={1}
            />
          ) : null}

          {displayPolyline.length > 1 ? (
            <Polyline
              coordinates={displayPolyline}
              strokeWidth={5}
              strokeColor={brand.primary}
              lineDashPattern={mapRide.serviceType === 'by_the_hour' ? [10, 6] : undefined}
              zIndex={2}
            />
          ) : null}
        </MapView>

        {!resolvingCoords && fullWaypoints.filter(isValidCoordinates).length === 0 ? (
          <View style={[styles.mapHint, { top: insets.top + 56 }]}>
            <AppText variant="bodySm" color="textPrimary">
              Coordenadas indisponíveis para o trajeto.
            </AppText>
          </View>
        ) : resolvingCoords || loadingRoadRoute ? (
          <View style={[styles.mapHint, { top: insets.top + 56 }]}>
            <AppText variant="bodySm" color="textPrimary">
              {resolvingCoords ? 'Carregando trajeto no mapa…' : 'Calculando rota rodoviária…'}
            </AppText>
          </View>
        ) : null}

        <SafeAreaView edges={['top']} style={styles.topBar} pointerEvents="box-none">
          <Pressable
            onPress={() => navigation.goBack()}
            hitSlop={12}
            style={styles.iconButton}
            accessibilityRole="button"
            accessibilityLabel="Voltar"
          >
            <HeroIcon icon={ArrowLeftIcon} size={22} color={brand.textPrimary} strokeWidth={2} />
          </Pressable>

          <View style={[styles.serviceBadge, { backgroundColor: brand.primary }]}>
            <AppText variant="label" style={{ color: brand.onPrimary }}>
              {labelForServiceType(mapRide.serviceType)}
            </AppText>
          </View>

          <Pressable
            onPress={fitMapToRoute}
            hitSlop={12}
            style={styles.iconButton}
            accessibilityRole="button"
            accessibilityLabel="Centralizar trajeto no mapa"
          >
            <HeroIcon icon={MapIcon} size={20} color={brand.textPrimary} strokeWidth={2} />
          </Pressable>
        </SafeAreaView>
      </View>

      <View
        style={[styles.bottomSheet, { paddingBottom: Math.max(insets.bottom, spacing.sm) }]}
        onLayout={(e) => setBottomSheetHeight(e.nativeEvent.layout.height)}
      >
        <ScrollView
          style={styles.bottomScroll}
          contentContainerStyle={styles.bottomScrollContent}
          showsVerticalScrollIndicator={false}
          bounces={false}
          nestedScrollEnabled
          keyboardShouldPersistTaps="handled"
        >
          <RideCard
            onTriggerEvidence={handleOpenEvidence}
            onOpenNoShow={handleOpenNoShow}
            onOpenExternalNav={handleOpenExternalNav}
            showNavigateAction={Boolean(nextDestination)}
          />
        </ScrollView>
      </View>
    </View>
  );
};

function renderStopMarkers(ride: Ride, state: RideStateName, timeline: RideEvent[]) {
  const markers: React.ReactNode[] = [];
  const { serviceType, pickup, dropoff, stops } = ride;

  if (isValidCoordinates(pickup.coords)) {
    const role = markerRoleForStop(ride, state, pickup, 'pickup', timeline);
    markers.push(
      <Marker
        key={`pickup-${pickup.id}`}
        coordinate={pickup.coords}
        title={pickup.label}
        description={pickup.address}
        pinColor={markerPinColor('pickup')}
        opacity={markerOpacityForRole(role)}
        zIndex={markerZIndexForRole(role)}
      />,
    );
  }

  if (serviceType === 'city_tour' && stops) {
    [...stops]
      .sort((a, b) => a.order - b.order)
      .forEach((stop) => {
        if (!isValidCoordinates(stop.coords)) return;
        const role = markerRoleForStop(ride, state, stop, 'stop', timeline);
        markers.push(
          <Marker
            key={`stop-${stop.id}`}
            coordinate={stop.coords}
            title={stop.label}
            description={stop.address}
            pinColor={markerPinColor('stop')}
            opacity={markerOpacityForRole(role)}
            zIndex={markerZIndexForRole(role)}
          />,
        );
      });
  }

  if (dropoff && isValidCoordinates(dropoff.coords)) {
    const role = markerRoleForStop(ride, state, dropoff, 'dropoff', timeline);
    markers.push(
      <Marker
        key={`dropoff-${dropoff.id}`}
        coordinate={dropoff.coords}
        title={dropoff.label}
        description={dropoff.address}
        pinColor={markerPinColor('dropoff')}
        opacity={markerOpacityForRole(role)}
        zIndex={markerZIndexForRole(role)}
      />,
    );
  }

  return markers;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#e8edf2',
  },
  fallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.sm,
  },
  mapArea: {
    flex: 1,
    minHeight: 180,
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: radii.pill,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.md,
  },
  serviceBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
    ...shadows.sm,
  },
  mapHint: {
    position: 'absolute',
    alignSelf: 'center',
    backgroundColor: 'rgba(255,255,255,0.95)',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    ...shadows.sm,
  },
  bottomSheet: {
    flexShrink: 0,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    maxHeight: BOTTOM_SHEET_MAX_HEIGHT,
  },
  bottomScroll: {
    flexShrink: 1,
  },
  bottomScrollContent: {
    flexGrow: 0,
  },
});
