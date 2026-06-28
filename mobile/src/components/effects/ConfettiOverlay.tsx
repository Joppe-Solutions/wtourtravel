import React, { useEffect, useMemo, useState } from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { useBrandColors } from '@/theme/brandStore';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const PARTICLE_COUNT = 28;
const DEFAULT_DURATION_MS = 2800;

type ParticleConfig = {
  id: number;
  left: number;
  size: number;
  color: string;
  delay: number;
  duration: number;
  drift: number;
};

type ConfettiParticleProps = {
  config: ParticleConfig;
  active: boolean;
};

const ConfettiParticle: React.FC<ConfettiParticleProps> = ({ config, active }) => {
  const progress = useSharedValue(0);
  const wobble = useSharedValue(0);

  useEffect(() => {
    if (!active) {
      progress.value = 0;
      wobble.value = 0;
      return;
    }

    progress.value = withDelay(
      config.delay,
      withTiming(1, { duration: config.duration, easing: Easing.out(Easing.quad) }),
    );

    wobble.value = withDelay(
      config.delay,
      withSequence(
        withTiming(1, { duration: config.duration / 2, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: config.duration / 2, easing: Easing.inOut(Easing.sin) }),
      ),
    );
  }, [active, config.delay, config.duration, progress, wobble]);

  const style = useAnimatedStyle(() => ({
    opacity: progress.value < 0.08 ? progress.value / 0.08 : 1 - (progress.value - 0.85) / 0.15,
    transform: [
      { translateY: -30 + progress.value * (SCREEN_HEIGHT + 80) },
      { translateX: wobble.value * config.drift },
      { rotate: `${progress.value * 360}deg` },
    ],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.particle,
        {
          left: config.left,
          width: config.size,
          height: config.size * 0.55,
          backgroundColor: config.color,
          borderRadius: config.size * 0.15,
        },
        style,
      ]}
    />
  );
};

type ConfettiOverlayProps = {
  active?: boolean;
  durationMs?: number;
};

export const ConfettiOverlay: React.FC<ConfettiOverlayProps> = ({
  active = true,
  durationMs = DEFAULT_DURATION_MS,
}) => {
  const brand = useBrandColors();
  const [visible, setVisible] = useState(active);

  useEffect(() => {
    if (!active) {
      setVisible(false);
      return;
    }

    setVisible(true);
    const timer = setTimeout(() => setVisible(false), durationMs);
    return () => clearTimeout(timer);
  }, [active, durationMs]);

  const particles = useMemo<ParticleConfig[]>(() => {
    const palette = ['#22c55e', '#3b82f6', '#eab308', '#f97316', '#ec4899', brand.primary, '#a855f7'];
    return Array.from({ length: PARTICLE_COUNT }, (_, id) => ({
      id,
      left: Math.random() * SCREEN_WIDTH,
      size: 7 + Math.random() * 7,
      color: palette[id % palette.length],
      delay: Math.random() * 350,
      duration: 1200 + Math.random() * 900,
      drift: (Math.random() - 0.5) * 36,
    }));
  }, [brand.primary]);

  if (!active || !visible) return null;

  return (
    <View pointerEvents="none" style={styles.container}>
      {particles.map((config) => (
        <ConfettiParticle key={config.id} config={config} active={visible} />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 10,
  },
  particle: {
    position: 'absolute',
    top: 0,
  },
});
