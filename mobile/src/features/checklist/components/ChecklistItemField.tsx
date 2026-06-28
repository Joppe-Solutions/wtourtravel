import React from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { AppButton, AppInput, AppText } from '@/components/base';
import { CameraIcon, HeroIcon, XMarkIcon } from '@/components/icons';
import { useBrandColors } from '@/theme/brandStore';
import { colors, radii, spacing } from '@theme';
import type { ChecklistItemDraft, ChecklistTemplateItem } from '@/types/checklist';

type Props = {
  item: ChecklistTemplateItem;
  draft: ChecklistItemDraft;
  onChange: (draft: ChecklistItemDraft) => void;
  onAddPhoto: () => void;
  onRemovePhoto: (index: number) => void;
  disabled?: boolean;
  error?: string | null;
};

export const ChecklistItemField: React.FC<Props> = ({
  item,
  draft,
  onChange,
  onAddPhoto,
  onRemovePhoto,
  disabled = false,
  error,
}) => {
  const brand = useBrandColors();
  const showFailPhoto =
    item.itemType === 'ok_nok' && draft.valueOk === false && item.requiresPhotoOnFail;
  const showFailDescription =
    item.itemType === 'ok_nok' && draft.valueOk === false && item.requiresDescription;
  const showPhotoField = item.itemType === 'photo' || showFailPhoto;
  
  // Determine if photo is required based on state
  const photoRequired = item.itemType === 'photo' || (showFailPhoto && item.requiresPhotoOnFail);
  // Determine if the whole item is strictly required (most are)
  const isRequired = item.itemType !== 'photo'; // typically all others are required
  const descriptionRequired = showFailDescription;

  const cardBorderColor = error ? colors.danger : brand.border;

  return (
    <View style={[styles.card, { borderColor: cardBorderColor, backgroundColor: brand.surface }]}>
      <View style={styles.titleRow}>
        <AppText variant="titleSm" style={{ flexShrink: 1 }}>
          {item.label}
        </AppText>
        {isRequired && <AppText variant="titleSm" style={{ color: colors.danger }}>*</AppText>}
      </View>
      
      {item.description ? (
        <AppText variant="bodySm" color="textSecondary">{item.description}</AppText>
      ) : null}

      {item.itemType === 'ok_nok' ? (
        <View style={styles.choiceRow}>
          <AppButton
            label="OK"
            variant={draft.valueOk === true ? 'primary' : 'secondary'}
            size="sm"
            onPress={() => onChange({ ...draft, valueOk: true, photoUris: [], description: '' })}
            disabled={disabled}
            style={styles.choiceButton}
          />
          <AppButton
            label="Reprovado"
            variant={draft.valueOk === false ? 'destructive' : 'secondary'}
            size="sm"
            onPress={() => onChange({ ...draft, valueOk: false })}
            disabled={disabled}
            style={styles.choiceButton}
          />
        </View>
      ) : null}

      {showFailDescription ? (
        <AppInput
          label={`Descreva o problema ${descriptionRequired ? '*' : ''}`}
          value={draft.description ?? ''}
          onChangeText={(value) => onChange({ ...draft, description: value })}
          placeholder="Explique o que foi encontrado..."
          editable={!disabled}
          multiline
        />
      ) : null}

      {item.itemType === 'numeric' ? (
        <AppInput
          label="Valor *"
          value={draft.valueNumeric ?? ''}
          onChangeText={(value) => onChange({ ...draft, valueNumeric: value })}
          keyboardType="numeric"
          editable={!disabled}
        />
      ) : null}

      {item.itemType === 'text' ? (
        <AppInput
          label="Resposta *"
          value={draft.valueText ?? ''}
          onChangeText={(value) => onChange({ ...draft, valueText: value })}
          editable={!disabled}
          multiline
        />
      ) : null}

      {item.itemType === 'date' ? (
        <AppInput
          label="Data *"
          value={draft.valueDate ?? ''}
          onChangeText={(value) => onChange({ ...draft, valueDate: value })}
          placeholder="AAAA-MM-DD"
          editable={!disabled}
        />
      ) : null}

      {showPhotoField ? (
        <View style={styles.photoBlock}>
          <View style={styles.titleRow}>
             <AppText variant="label" color="textSecondary">
               {photoRequired ? 'Adicione ao menos uma foto' : 'Adicionar foto (opcional)'}
             </AppText>
             {photoRequired && <AppText variant="label" style={{ color: colors.danger }}>*</AppText>}
          </View>
          <View style={styles.photoRow}>
            {draft.photoUris.map((uri, index) => (
              <View key={`${uri}-${index}`} style={styles.thumbContainer}>
                <Image source={{ uri }} style={styles.thumb} />
                {!disabled && (
                  <Pressable 
                    style={styles.removePhotoBtn} 
                    onPress={() => onRemovePhoto(index)}
                    hitSlop={8}
                  >
                    <HeroIcon icon={XMarkIcon} size={14} color="#fff" strokeWidth={2.5} />
                  </Pressable>
                )}
              </View>
            ))}
            <Pressable
              onPress={onAddPhoto}
              disabled={disabled}
              style={[styles.addPhoto, { borderColor: brand.border }]}
              accessibilityRole="button"
              accessibilityLabel="Adicionar foto"
            >
              <HeroIcon icon={CameraIcon} size={22} color={brand.primary} />
              <AppText variant="bodySm" style={{ color: brand.primary }}>Foto</AppText>
            </Pressable>
          </View>
        </View>
      ) : null}

      {error ? (
        <AppText variant="bodySm" style={{ color: colors.danger, marginTop: spacing.xs }}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.sm,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  choiceRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  choiceButton: {
    flex: 1,
  },
  photoBlock: {
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  photoRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    alignItems: 'center',
  },
  thumbContainer: {
    position: 'relative',
  },
  thumb: {
    width: 72,
    height: 72,
    borderRadius: radii.md,
    backgroundColor: '#f1f5f9',
  },
  removePhotoBtn: {
    position: 'absolute',
    top: -6,
    right: -6,
    backgroundColor: colors.danger,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  addPhoto: {
    width: 72,
    height: 72,
    borderRadius: radii.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: '#f8fafc',
  },
});
