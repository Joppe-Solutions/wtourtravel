import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useState,
} from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { ChevronRightIcon } from '@/components/icons';
import { useBrandColors } from '@/theme/brandStore';

import { AppText } from '../AppText';
import { shadows, spacing, typography } from '@theme';

export type SlideButtonHandle = {
  reset: () => void;
};

export type SlideButtonProps = {
  label: string;
  confirmLabel?: string;
  onSlideComplete: () => void;
  disabled?: boolean;
  threshold?: number;
  trackColor?: string;
  thumbColor?: string;
  labelColor?: string;
  height?: number;
  testID?: string;
};

const THUMB_PADDING = 4;

export const SlideButton = forwardRef<SlideButtonHandle, SlideButtonProps>(
  (
    {
      label,
      confirmLabel = 'Confirmado',
      onSlideComplete,
      disabled = false,
      threshold = 0.85,
      trackColor,
      thumbColor,
      labelColor,
      height = 56,
      testID,
    },
    ref,
  ) => {
    const brand = useBrandColors();
    const [trackWidth, setTrackWidth] = useState(0);
    const [completed, setCompleted] = useState(false);

    const resolvedTrackColor = trackColor ?? brand.primarySoft;
    const resolvedThumbColor = thumbColor ?? brand.primary;
    const resolvedLabelColor = labelColor ?? brand.primaryStrong;

    const thumbSize = height - THUMB_PADDING * 2;
    const maxTranslate = Math.max(0, trackWidth - thumbSize - THUMB_PADDING * 2);
    const labelInset = thumbSize + THUMB_PADDING * 2 + spacing.sm;

    const translateX = useSharedValue(0);
    const maxTranslateSV = useSharedValue(0);

    useEffect(() => {
      maxTranslateSV.value = maxTranslate;
    }, [maxTranslate, maxTranslateSV]);

    const handleLayout = useCallback((event: LayoutChangeEvent) => {
      setTrackWidth(event.nativeEvent.layout.width);
    }, []);

    const reset = useCallback(() => {
      setCompleted(false);
      translateX.value = withSpring(0, { damping: 18, stiffness: 180 });
    }, [translateX]);

    const handleSuccess = useCallback(() => {
      onSlideComplete();
      // Libera o controle rapidamente para a próxima etapa.
      setTimeout(() => {
        reset();
      }, 450);
    }, [onSlideComplete, reset]);

    useImperativeHandle(ref, () => ({ reset }), [reset]);

    useEffect(() => {
      reset();
    }, [label, reset]);

    const panGesture = useMemo(
      () =>
        Gesture.Pan()
          .enabled(!disabled && !completed)
          .activeOffsetX([-8, 8])
          .failOffsetY([-12, 12])
          .onUpdate((event) => {
            const max = maxTranslateSV.value;
            if (max <= 0) return;
            translateX.value = Math.min(Math.max(0, event.translationX), max);
          })
          .onEnd(() => {
            const max = maxTranslateSV.value;
            if (max <= 0) {
              translateX.value = withSpring(0);
              return;
            }
            const passed = translateX.value >= max * threshold;
            if (passed) {
              translateX.value = withTiming(max, { duration: 120 }, (finished) => {
                if (finished) {
                  runOnJS(setCompleted)(true);
                  runOnJS(handleSuccess)();
                }
              });
            } else {
              translateX.value = withSpring(0, { damping: 16, stiffness: 220 });
            }
          }),
      [completed, disabled, handleSuccess, maxTranslateSV, threshold, translateX],
    );

    const thumbStyle = useAnimatedStyle(() => ({
      transform: [{ translateX: translateX.value }],
    }));

    const fillStyle = useAnimatedStyle(() => ({
      width: translateX.value + thumbSize + THUMB_PADDING * 2,
    }));

    const labelStyle = useAnimatedStyle(() => {
      const max = maxTranslateSV.value || 1;
      return {
        opacity: interpolate(
          translateX.value,
          [0, max * 0.6, max],
          [1, 0.4, 0],
          Extrapolation.CLAMP,
        ),
      };
    });

    return (
      <View
        testID={testID}
        onLayout={handleLayout}
        style={[
          styles.track,
          { height, borderRadius: height / 2, backgroundColor: resolvedTrackColor },
          disabled && styles.disabled,
        ]}
      >
        <Animated.View
          pointerEvents="none"
          style={[
            styles.fill,
            { backgroundColor: resolvedThumbColor, borderRadius: height / 2, opacity: 0.18 },
            fillStyle,
          ]}
        />

        <Animated.View
          pointerEvents="none"
          style={[
            styles.labelWrapper,
            { paddingLeft: labelInset, paddingRight: spacing.md },
            labelStyle,
          ]}
        >
          <AppText
            variant="label"
            style={{ color: completed ? '#16a34a' : resolvedLabelColor, ...typography.label }}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.82}
          >
            {completed ? confirmLabel : label}
          </AppText>
        </Animated.View>

        <GestureDetector gesture={panGesture}>
          <Animated.View
            style={[
              styles.thumb,
              {
                width: thumbSize,
                height: thumbSize,
                borderRadius: thumbSize / 2,
                backgroundColor: resolvedThumbColor,
                left: THUMB_PADDING,
                top: THUMB_PADDING,
              },
              thumbStyle,
            ]}
          >
            <View style={styles.chevronGroup}>
              <ChevronRightIcon width={18} height={18} color={brand.onPrimary} strokeWidth={2.5} />
              <ChevronRightIcon width={18} height={18} color={brand.onPrimary} strokeWidth={2.5} />
            </View>
          </Animated.View>
        </GestureDetector>
      </View>
    );
  },
);

SlideButton.displayName = 'SlideButton';

const styles = StyleSheet.create({
  track: {
    width: '100%',
    justifyContent: 'center',
    overflow: 'hidden',
    ...shadows.sm,
  },
  disabled: {
    opacity: 0.5,
  },
  fill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
  },
  labelWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumb: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.md,
  },
  chevronGroup: {
    flexDirection: 'row',
    gap: -4,
  },
});
