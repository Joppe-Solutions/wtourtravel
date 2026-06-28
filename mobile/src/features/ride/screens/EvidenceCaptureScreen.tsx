import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Camera, useCameraDevice, useCameraPermission } from 'react-native-vision-camera';

import { AppButton, AppText } from '@/components/base';
import { EVIDENCE_PHOTOS_REQUIRED } from '@/features/ride/constants';
import { useRideState } from '@/features/ride/hooks/useRideState';
import { LocationFix, getCurrentLocation } from '@/services/location';
import { requestCameraPermission } from '@/services/permissions';
import { useBrandColors } from '@/theme/brandStore';
import { radii, shadows, spacing } from '@theme';
import { Evidence } from '@/types/domain';
import { formatCoords, formatDateTime } from '@/utils/format';
import { RootStackParamList } from '@/navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'EvidenceCapture'>;

type CaptureState =
  | { phase: 'initializing' }
  | { phase: 'ready'; photos: string[] }
  | { phase: 'taking' }
  | { phase: 'review'; photos: string[]; coords: LocationFix; capturedAt: string }
  | { phase: 'submitting' }
  | { phase: 'error'; message: string };

export const EvidenceCaptureScreen: React.FC<Props> = ({ navigation, route }) => {
  const { kind } = route.params;
  const brand = useBrandColors();
  const camera = useRef<Camera>(null);
  const device = useCameraDevice('back');
  const { hasPermission } = useCameraPermission();

  const [tick, setTick] = useState(Date.now());
  const [state, setState] = useState<CaptureState>({ phase: 'initializing' });
  const [liveCoords, setLiveCoords] = useState<LocationFix | null>(null);

  const { send } = useRideState();

  const heading = kind === 'pickup' ? 'Evidência de embarque' : 'Evidência de desembarque';
  const intent = kind === 'pickup' ? 'CONFIRM_BOARDING' : 'COMPLETE_RIDE';

  useEffect(() => {
    let active = true;
    (async () => {
      const cam = hasPermission ? 'granted' : await requestCameraPermission();
      if (!active) return;
      if (cam !== 'granted') {
        setState({
          phase: 'error',
          message: 'Sem permissão de câmera. Habilite nos ajustes para registrar a evidência.',
        });
        return;
      }
      try {
        const fix = await getCurrentLocation();
        if (!active) return;
        setLiveCoords(fix);
        setState({ phase: 'ready', photos: [] });
      } catch (err) {
        if (!active) return;
        setState({
          phase: 'error',
          message:
            err instanceof Error
              ? `Sem localização: ${err.message}`
              : 'Não foi possível obter sua localização.',
        });
      }
    })();
    return () => {
      active = false;
    };
  }, [hasPermission]);

  useEffect(() => {
    const id = setInterval(() => setTick(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const overlayTimestamp = useMemo(() => formatDateTime(new Date(tick).toISOString()), [tick]);
  const overlayCoords = liveCoords ? formatCoords(liveCoords) : '— GPS sem fixação —';

  const currentPhotoIndex =
    state.phase === 'review'
      ? EVIDENCE_PHOTOS_REQUIRED
      : state.phase === 'ready'
        ? state.photos.length + 1
        : 1;

  const handleCapture = useCallback(async () => {
    if (!camera.current || state.phase !== 'ready') return;
    const currentPhotos = state.photos;
    setState({ phase: 'taking' });
    try {
      const photo = await camera.current.takePhoto({
        flash: 'auto',
        enableShutterSound: false,
      });
      const coords = await getCurrentLocation();
      setLiveCoords(coords);
      const uri = Platform.OS === 'android' ? `file://${photo.path}` : photo.path;
      const nextPhotos = [...currentPhotos, uri];

      if (nextPhotos.length >= EVIDENCE_PHOTOS_REQUIRED) {
        setState({
          phase: 'review',
          photos: nextPhotos,
          coords,
          capturedAt: new Date().toISOString(),
        });
      } else {
        setState({ phase: 'ready', photos: nextPhotos });
      }
    } catch (err) {
      setState({
        phase: 'error',
        message: err instanceof Error ? err.message : 'Falha ao capturar a foto.',
      });
    }
  }, [state]);

  const handleRetakeAll = useCallback(() => {
    setState({ phase: 'ready', photos: [] });
  }, []);

  const handleConfirm = useCallback(() => {
    if (state.phase !== 'review') return;

    const evidence: Evidence = {
      kind,
      fileUris: state.photos,
      capturedAt: state.capturedAt,
      coords: { latitude: state.coords.latitude, longitude: state.coords.longitude },
      accuracyMeters: state.coords.accuracy,
    };

    setState({ phase: 'submitting' });
    const result =
      intent === 'CONFIRM_BOARDING'
        ? send({ type: 'CONFIRM_BOARDING', evidence })
        : send({ type: 'COMPLETE_RIDE', evidence });

    if (!result.ok) {
      Alert.alert('Não foi possível confirmar', result.reason);
      setState({
        phase: 'review',
        photos: state.photos,
        coords: state.coords,
        capturedAt: state.capturedAt,
      });
      return;
    }

    if (intent === 'COMPLETE_RIDE') {
      navigation.replace('RideCompleted', {
        rideId: route.params.rideId,
        outcome: 'completed',
      });
      return;
    }

    navigation.goBack();
  }, [intent, kind, navigation, route.params.rideId, send, state]);

  if (state.phase === 'initializing') {
    return (
      <SafeAreaView style={[styles.fallback, { backgroundColor: brand.background }]} edges={['top', 'bottom']}>
        <ActivityIndicator color={brand.primary} />
        <AppText variant="bodySm" color="textMuted">Preparando câmera…</AppText>
      </SafeAreaView>
    );
  }

  if (!device) {
    return (
      <SafeAreaView style={[styles.fallback, { backgroundColor: brand.background }]} edges={['top', 'bottom']}>
        <AppText variant="titleMd" align="center">
          Câmera indisponível neste dispositivo ou sem permissão.
        </AppText>
        <AppButton label="Voltar" variant="secondary" onPress={() => navigation.goBack()} />
      </SafeAreaView>
    );
  }

  if (state.phase === 'error') {
    return (
      <SafeAreaView style={[styles.fallback, { backgroundColor: brand.background }]} edges={['top', 'bottom']}>
        <AppText variant="titleMd" align="center">{state.message}</AppText>
        <AppButton label="Voltar" variant="secondary" onPress={() => navigation.goBack()} />
      </SafeAreaView>
    );
  }

  const photosForPreview =
    state.phase === 'review' ? state.photos : state.phase === 'ready' ? state.photos : [];

  return (
    <View style={styles.container}>
      {state.phase === 'review' ? (
        <ScrollView contentContainerStyle={styles.reviewScroll}>
          {state.photos.map((uri, index) => (
            <Image key={`${uri}-${index}`} source={{ uri }} style={styles.reviewImage} resizeMode="cover" />
          ))}
        </ScrollView>
      ) : (
        <Camera
          ref={camera}
          device={device}
          isActive
          photo
          enableZoomGesture
          style={StyleSheet.absoluteFillObject}
        />
      )}

      <SafeAreaView edges={['top']} style={styles.topOverlay} pointerEvents="box-none">
        <View style={styles.metaBadge}>
          <AppText variant="overline" color="onPrimary">{heading}</AppText>
          <AppText variant="bodySm" color="onPrimary">
            Foto {Math.min(currentPhotoIndex, EVIDENCE_PHOTOS_REQUIRED)} de {EVIDENCE_PHOTOS_REQUIRED}
          </AppText>
          <AppText variant="bodySm" color="onPrimary">{overlayTimestamp}</AppText>
          <AppText variant="mono" color="onPrimary">
            {state.phase === 'review' ? formatCoords(state.coords) : overlayCoords}
          </AppText>
        </View>

        <Pressable
          onPress={() => navigation.goBack()}
          style={styles.closeButton}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Cancelar captura"
        >
          <View style={styles.closeIconA} />
          <View style={styles.closeIconB} />
        </Pressable>
      </SafeAreaView>

      {photosForPreview.length > 0 && state.phase === 'ready' ? (
        <View style={styles.thumbStrip}>
          {photosForPreview.map((uri, index) => (
            <Image key={`${uri}-${index}`} source={{ uri }} style={styles.thumb} />
          ))}
        </View>
      ) : null}

      <SafeAreaView edges={['bottom']} style={styles.bottomOverlay}>
        {state.phase === 'review' ? (
          <View style={styles.previewActions}>
            <AppButton label="Refazer" variant="secondary" size="md" fullWidth onPress={handleRetakeAll} />
            <AppButton label="Confirmar" variant="primary" size="md" fullWidth onPress={handleConfirm} />
          </View>
        ) : (
          <View style={styles.shutterWrapper}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Capturar foto"
              onPress={handleCapture}
              disabled={state.phase === 'taking'}
              style={styles.shutterOuter}
            >
              <View style={[styles.shutterInner, state.phase === 'taking' && styles.shutterInnerActive]} />
            </Pressable>
            <AppText variant="bodySm" color="onPrimary" align="center" style={styles.helper}>
              {state.phase === 'taking'
                ? 'Capturando…'
                : `Registre ${EVIDENCE_PHOTOS_REQUIRED} fotos do local (${photosForPreview.length}/${EVIDENCE_PHOTOS_REQUIRED})`}
            </AppText>
          </View>
        )}

        {state.phase === 'submitting' ? (
          <View style={styles.submittingOverlay}>
            <ActivityIndicator color={brand.onPrimary} />
            <AppText variant="bodySm" color="onPrimary">Salvando…</AppText>
          </View>
        ) : null}
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  fallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.xl,
  },
  topOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  metaBadge: {
    flex: 1,
    marginTop: spacing.md,
    padding: spacing.md,
    backgroundColor: 'rgba(10, 15, 28, 0.7)',
    borderRadius: radii.lg,
    gap: 2,
  },
  closeButton: {
    width: 44,
    height: 44,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(10, 15, 28, 0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: spacing.md,
    marginTop: spacing.md,
  },
  closeIconA: {
    position: 'absolute',
    width: 16,
    height: 2,
    backgroundColor: '#fff',
    transform: [{ rotate: '45deg' }],
  },
  closeIconB: {
    position: 'absolute',
    width: 16,
    height: 2,
    backgroundColor: '#fff',
    transform: [{ rotate: '-45deg' }],
  },
  thumbStrip: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: 160,
    flexDirection: 'row',
    gap: spacing.sm,
  },
  thumb: {
    width: 56,
    height: 56,
    borderRadius: radii.md,
    borderWidth: 2,
    borderColor: '#fff',
  },
  bottomOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: spacing.lg,
  },
  shutterWrapper: { alignItems: 'center', gap: spacing.sm },
  shutterOuter: {
    width: 88,
    height: 88,
    borderRadius: radii.pill,
    borderWidth: 4,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.lg,
  },
  shutterInner: {
    width: 68,
    height: 68,
    borderRadius: radii.pill,
    backgroundColor: '#fff',
  },
  shutterInnerActive: { backgroundColor: '#dc2626' },
  helper: { marginTop: spacing.xs },
  previewActions: { gap: spacing.sm },
  reviewScroll: { flexGrow: 1, gap: spacing.sm, padding: spacing.lg, paddingTop: 120 },
  reviewImage: {
    width: '100%',
    height: 280,
    borderRadius: radii.lg,
    backgroundColor: '#111',
  },
  submittingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(10, 15, 28, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
});
