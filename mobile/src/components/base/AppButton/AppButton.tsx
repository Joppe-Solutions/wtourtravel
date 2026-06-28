import React, { memo, useMemo } from 'react';
import {
  ActivityIndicator,
  Pressable,
  PressableStateCallbackType,
  StyleSheet,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { useBrandColors } from '@/theme/brandStore';
import { colors } from '@theme';

import { AppText } from '../AppText';
import { getButtonStyles } from './AppButton.styles';
import { AppButtonProps } from './AppButton.types';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const AppButtonComponent: React.FC<AppButtonProps> = ({
  label,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  disabled = false,
  fullWidth = false,
  leadingIcon,
  trailingIcon,
  accessibilityLabel,
  style,
  onPress,
  ...rest
}) => {
  const brand = useBrandColors();
  const styles = useMemo(() => getButtonStyles(variant, size, brand), [variant, size, brand]);
  const isDisabled = disabled || isLoading;

  const indicatorColor =
    variant === 'secondary' || variant === 'ghost' ? colors.primary : colors.onPrimary;

  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.96, { damping: 15, stiffness: 200 });
  };
  
  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15, stiffness: 200 });
  };

  const renderChild = ({ pressed }: PressableStateCallbackType) => {
    const isPrimary = variant === 'primary';
    const containerProps = {
      style: [
        styles.container,
        pressed && !isDisabled && styles.containerPressed,
        isDisabled && styles.containerDisabled,
        fullWidth && containerStyles.fullWidth,
        isPrimary && { backgroundColor: 'transparent', borderWidth: 0 }
      ],
    };

    const content = (
      <>
        {isLoading ? (
          <ActivityIndicator color={indicatorColor} />
        ) : (
          <>
            {leadingIcon ? (
              <>
                {leadingIcon}
                <View style={styles.gap} />
              </>
            ) : null}

            <AppText
              style={[styles.label, isDisabled && styles.labelDisabled]}
              numberOfLines={1}
            >
              {label}
            </AppText>

            {trailingIcon ? (
              <>
                <View style={styles.gap} />
                {trailingIcon}
              </>
            ) : null}
          </>
        )}
      </>
    );

    if (isPrimary && !isDisabled) {
      return (
        <LinearGradient
          colors={[brand.primary, brand.secondary]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={containerProps.style}
        >
          {content}
        </LinearGradient>
      );
    }

    if (isPrimary && isDisabled) {
      return (
        <View style={containerProps.style}>
           {content}
        </View>
      )
    }

    return <View style={containerProps.style}>{content}</View>;
  };

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: isLoading }}
      accessibilityLabel={accessibilityLabel ?? label}
      disabled={isDisabled}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      hitSlop={8}
      android_ripple={
        variant === 'ghost' || variant === 'secondary'
          ? { color: colors.primarySoft, borderless: false }
          : undefined
      }
      style={[fullWidth && containerStyles.fullWidth, style, animatedStyle]}
      {...rest}
    >
      {renderChild}
    </AnimatedPressable>
  );
};

const containerStyles = StyleSheet.create({
  fullWidth: {
    width: '100%',
  },
});

export const AppButton = memo(AppButtonComponent);

