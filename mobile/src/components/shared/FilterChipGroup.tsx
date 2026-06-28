import React from 'react';
import { Pressable, ScrollView, StyleSheet } from 'react-native';

import { AppText } from '@/components/base';
import { useBrandColors } from '@/theme/brandStore';
import { radii, spacing } from '@theme';

type FilterChipProps<T extends string> = {
  label: string;
  value: T;
  selected: T;
  onSelect: (value: T) => void;
};

export function FilterChip<T extends string>({
  label,
  value,
  selected,
  onSelect,
}: FilterChipProps<T>) {
  const brand = useBrandColors();
  const active = value === selected;

  return (
    <Pressable
      onPress={() => onSelect(value)}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={[
        styles.chip,
        {
          backgroundColor: active ? brand.primary : brand.surface,
          borderColor: active ? brand.primary : brand.border,
        },
      ]}
    >
      <AppText variant="label" style={{ color: active ? brand.onPrimary : brand.textSecondary }}>
        {label}
      </AppText>
    </Pressable>
  );
}

type FilterGroupProps<T extends string> = {
  options: Array<{ value: T; label: string }>;
  selected: T;
  onSelect: (value: T) => void;
};

export function FilterChipGroup<T extends string>({
  options,
  selected,
  onSelect,
}: FilterGroupProps<T>) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {options.map((option) => (
        <FilterChip
          key={option.value}
          label={option.label}
          value={option.value}
          selected={selected}
          onSelect={onSelect}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
});
