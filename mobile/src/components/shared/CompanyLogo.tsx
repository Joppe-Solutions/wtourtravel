import React from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/base';
import { useBrandColors, useBrandMeta } from '@/theme/brandStore';
import { radii } from '@theme';

type Props = {
  size?: 'sm' | 'md' | 'lg';
};

const sizeMap = {
  sm: 48,
  md: 72,
  lg: 96,
};

export const CompanyLogo: React.FC<Props> = ({ size = 'md' }) => {
  const brand = useBrandColors();
  const { logoUrl, companyName } = useBrandMeta();
  const dimension = sizeMap[size];
  const initials = (companyName ?? 'WTT')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  if (logoUrl) {
    return (
      <Image
        source={{ uri: logoUrl }}
        style={[styles.logoImage, { width: dimension, height: dimension }]}
        resizeMode="contain"
        accessibilityLabel={companyName ?? 'Logo da empresa'}
      />
    );
  }

  return (
    <View
      style={[
        styles.fallback,
        {
          width: dimension,
          height: dimension,
          borderRadius: radii.lg,
          backgroundColor: brand.primary,
        },
      ]}
    >
      <AppText variant={size === 'sm' ? 'titleSm' : 'titleLg'} style={{ color: brand.onPrimary }}>
        {initials}
      </AppText>
    </View>
  );
};

const styles = StyleSheet.create({
  logoImage: {
    borderRadius: radii.lg,
  },
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
