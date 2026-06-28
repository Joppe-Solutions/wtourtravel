import React, { forwardRef, useState } from 'react';
import {
  NativeSyntheticEvent,
  StyleSheet,
  TextInput,
  TextInputFocusEventData,
  TextInputProps,
  View,
} from 'react-native';

import { AppText } from '../AppText';
import { colors, radii, spacing, theme, typography } from '@theme';

export type AppInputProps = TextInputProps & {
  label?: string;
  helperText?: string;
  errorText?: string;
  leadingAdornment?: React.ReactNode;
  trailingAdornment?: React.ReactNode;
};

/** Espelha `.form-input`, `.form-label` e `.form-group` do frontend */
export const AppInput = forwardRef<TextInput, AppInputProps>(
  (
    {
      label,
      helperText,
      errorText,
      leadingAdornment,
      trailingAdornment,
      onFocus,
      onBlur,
      style,
      editable = true,
      ...rest
    },
    ref,
  ) => {
    const [focused, setFocused] = useState(false);
    const hasError = !!errorText;
    const hasLeadingIcon = !!leadingAdornment;

    const handleFocus = (event: NativeSyntheticEvent<TextInputFocusEventData>) => {
      setFocused(true);
      onFocus?.(event);
    };

    const handleBlur = (event: NativeSyntheticEvent<TextInputFocusEventData>) => {
      setFocused(false);
      onBlur?.(event);
    };

    return (
      <View style={styles.wrapper}>
        {label ? (
          <AppText variant="label" style={styles.label}>
            {label}
          </AppText>
        ) : null}

        <View
          style={[
            styles.field,
            focused && !hasError && styles.fieldFocused,
            hasError && styles.fieldError,
            !editable && styles.fieldDisabled,
          ]}
        >
          {leadingAdornment ? <View style={styles.leadingAdornment}>{leadingAdornment}</View> : null}

          <TextInput
            ref={ref}
            placeholderTextColor={colors.textMuted}
            selectionColor={colors.primary}
            editable={editable}
            onFocus={handleFocus}
            onBlur={handleBlur}
            style={[
              styles.input,
              hasLeadingIcon && styles.inputWithIcon,
              trailingAdornment ? styles.inputWithTrailing : null,
              style,
            ]}
            {...rest}
          />

          {trailingAdornment ? (
            <View style={styles.trailingAdornment}>{trailingAdornment}</View>
          ) : null}
        </View>

        {hasError ? (
          <AppText variant="bodySm" color="danger" style={styles.helper}>
            {errorText}
          </AppText>
        ) : helperText ? (
          <AppText variant="bodySm" color="textMuted" style={styles.helper}>
            {helperText}
          </AppText>
        ) : null}
      </View>
    );
  },
);

AppInput.displayName = 'AppInput';

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    gap: spacing.formGap,
  },
  label: {
    marginBottom: 0,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: theme.controlHeight,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },
  fieldFocused: {
    borderColor: colors.primary,
    // RN não suporta box-shadow igual ao web; borda azul + leve fundo
    backgroundColor: colors.surface,
  },
  fieldError: {
    borderColor: colors.danger,
  },
  fieldDisabled: {
    backgroundColor: colors.surfaceMuted,
  },
  leadingAdornment: {
    position: 'absolute',
    left: 12,
    zIndex: 1,
  },
  trailingAdornment: {
    position: 'absolute',
    right: 12,
    zIndex: 1,
  },
  input: {
    flex: 1,
    minHeight: theme.controlHeight,
    paddingHorizontal: spacing.md,
    paddingVertical: 0,
    ...typography.bodyMd,
    color: colors.textPrimary,
  },
  inputWithIcon: {
    paddingLeft: 40,
  },
  inputWithTrailing: {
    paddingRight: 44,
  },
  helper: {
    fontSize: 13,
    marginTop: 0,
  },
});
