import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';

import { AppText } from '@/components/base';
import { spacing } from '@theme';

type Props = {
  overline?: string;
  title: string;
  subtitle?: string;
  style?: ViewStyle;
  trailing?: React.ReactNode;
};

export const ScreenHeader: React.FC<Props> = ({ overline, title, subtitle, style, trailing }) => (
  <View style={[styles.header, style]}>
    <View style={styles.textBlock}>
      {overline ? (
        <AppText variant="overline" color="textMuted">{overline}</AppText>
      ) : null}
      <AppText variant="displayMd">{title}</AppText>
      {subtitle ? (
        <AppText variant="bodySm" color="textSecondary">{subtitle}</AppText>
      ) : null}
    </View>
    {trailing}
  </View>
);

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
  },
  textBlock: {
    flex: 1,
    gap: spacing.xs,
  },
});
