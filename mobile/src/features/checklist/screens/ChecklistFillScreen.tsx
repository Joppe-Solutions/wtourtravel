import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { launchCamera } from 'react-native-image-picker';

import { ArrowLeftIcon, HeroIcon } from '@/components/icons';
import { ChecklistItemField } from '@/features/checklist/components/ChecklistItemField';
import { buildInitialDrafts } from '@/services/api/checklist-api';
import { checklistApi, submitVehicleChecklist } from '@/services/api/checklist-service';
import { HttpError } from '@/services/api/httpClient';
import { useAuthStore } from '@/features/auth/store/authStore';
import { getCurrentLocation } from '@/services/location';
import { RootStackParamList } from '@/navigation/types';
import { AppButton, AppInput, AppText } from '@/components/base';
import { spacing } from '@theme';
import { useBrandColors } from '@/theme/brandStore';
import type {
  ChecklistItemDraft,
  ChecklistTemplate,
  ChecklistTemplateItem,
} from '@/types/checklist';

type Props = NativeStackScreenProps<RootStackParamList, 'ChecklistFill'>;

export const ChecklistFillScreen: React.FC<Props> = ({ navigation, route }) => {
  const brand = useBrandColors();
  const handleDriverAuthFailure = useAuthStore((s) => s.handleDriverAuthFailure);
  const {
    checklistTemplateId,
    vehicleId,
    bookingId,
    vehicleChecklistId,
    title,
    vehicleLabel,
    bookingCode,
    templateJson,
  } = route.params;

  const [template, setTemplate] = useState<ChecklistTemplate | null>(() => {
    if (!templateJson) return null;
    try {
      return JSON.parse(templateJson) as ChecklistTemplate;
    } catch {
      return null;
    }
  });
  
  const [drafts, setDrafts] = useState<Record<number, ChecklistItemDraft>>({});
  const [errors, setErrors] = useState<Record<number, string>>({});
  const [observations, setObservations] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  
  const scrollRef = useRef<ScrollView>(null);
  const itemLayouts = useRef<Record<number, number>>({});

  const loadTemplate = useCallback(async () => {
    setLoading(true);
    try {
      if (vehicleChecklistId) {
        const checklist = await checklistApi.show(vehicleChecklistId);
        setTemplate(checklist.template);
        setDrafts(buildInitialDrafts(checklist.template, checklist.responses));
        setObservations(checklist.observations ?? '');
        return;
      }

      if (template?.items.length) {
        setDrafts(buildInitialDrafts(template));
        return;
      }

      const fetched = await checklistApi.getTemplate(checklistTemplateId);
      setTemplate(fetched);
      setDrafts(buildInitialDrafts(fetched));
    } catch (err) {
      if (err instanceof HttpError && err.isDriverAuthError) {
        await handleDriverAuthFailure();
        navigation.goBack();
        return;
      }

      const message = err instanceof Error ? err.message : 'Falha ao carregar checklist.';
      Alert.alert('Erro', message);
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  }, [checklistTemplateId, handleDriverAuthFailure, navigation, template, vehicleChecklistId]);

  useEffect(() => {
    void loadTemplate();
  }, [loadTemplate]);

  const items = useMemo(() => template?.items ?? [], [template]);

  const updateDraft = (itemId: number, draft: ChecklistItemDraft) => {
    setDrafts((current) => ({ ...current, [itemId]: draft }));
    if (errors[itemId]) {
      setErrors((current) => {
        const next = { ...current };
        delete next[itemId];
        return next;
      });
    }
  };

  const pickPhoto = async (itemId: number) => {
    const result = await launchCamera({
      mediaType: 'photo',
      quality: 0.8,
      cameraType: 'back',
    });

    if (result.didCancel || !result.assets?.[0]?.uri) return;

    const uri = result.assets[0].uri;
    const draft = drafts[itemId];
    if (!draft) return;

    updateDraft(itemId, {
      ...draft,
      photoUris: [...draft.photoUris, uri],
    });
  };

  const removePhoto = (itemId: number, photoIndex: number) => {
    const draft = drafts[itemId];
    if (!draft) return;

    const newPhotoUris = [...draft.photoUris];
    newPhotoUris.splice(photoIndex, 1);
    
    updateDraft(itemId, {
      ...draft,
      photoUris: newPhotoUris,
    });
  };

  const validateDrafts = (): number | null => {
    const newErrors: Record<number, string> = {};
    let firstErrorId: number | null = null;

    for (const item of items) {
      const draft = drafts[item.id];
      let itemError: string | null = null;

      if (!draft) {
        itemError = `Responda este item.`;
      } else if (item.itemType === 'ok_nok' && draft.valueOk == null) {
        itemError = `Marque OK ou Reprovado.`;
      } else if (item.itemType === 'numeric' && !draft.valueNumeric?.trim()) {
        itemError = `Informe o valor.`;
      } else if (item.itemType === 'text' && !draft.valueText?.trim()) {
        itemError = `Preencha a resposta.`;
      } else if (item.itemType === 'date' && !draft.valueDate?.trim()) {
        itemError = `Informe a data.`;
      } else if (item.itemType === 'photo' && draft.photoUris.length === 0) {
        itemError = `Adicione ao menos uma foto.`;
      } else if (
        item.itemType === 'ok_nok' &&
        draft.valueOk === false &&
        item.requiresDescription &&
        !draft.description?.trim()
      ) {
        itemError = `Descreva o problema encontrado.`;
      } else if (
        item.itemType === 'ok_nok' &&
        draft.valueOk === false &&
        item.requiresPhotoOnFail &&
        draft.photoUris.length === 0
      ) {
        itemError = `Adicione uma foto comprovando o problema.`;
      }

      if (itemError) {
        newErrors[item.id] = itemError;
        if (firstErrorId === null) {
          firstErrorId = item.id;
        }
      }
    }

    setErrors(newErrors);
    return firstErrorId;
  };

  const handleSubmit = async () => {
    const firstErrorId = validateDrafts();
    if (firstErrorId !== null) {
      Alert.alert('Checklist incompleto', 'Alguns itens obrigatórios não foram preenchidos.');
      const yOffset = itemLayouts.current[firstErrorId];
      if (yOffset !== undefined && scrollRef.current) {
        scrollRef.current.scrollTo({ y: yOffset - spacing.md, animated: true });
      }
      return;
    }

    setSubmitting(true);
    try {
      const location = await getCurrentLocation().catch(() => null);
      const driverLat = location?.latitude ?? 0;
      const driverLon = location?.longitude ?? 0;

      await submitVehicleChecklist({
        checklistTemplateId,
        vehicleId,
        bookingId,
        vehicleChecklistId,
        driverLat,
        driverLon,
        complete: true,
        observations,
        drafts: items.map((item) => drafts[item.id]).filter(Boolean),
      });

      Alert.alert('Checklist enviado', 'Suas respostas foram registradas com sucesso.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (err) {
      if (err instanceof HttpError && err.isDriverAuthError) {
        await handleDriverAuthFailure();
        return;
      }

      const message = err instanceof Error ? err.message : 'Não foi possível enviar o checklist.';
      Alert.alert('Erro ao enviar', message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !template) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: brand.background }]}>
        <AppText variant="bodyMd">Carregando checklist…</AppText>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: brand.background }]} edges={['top', 'bottom']}>
      <ScrollView ref={scrollRef} contentContainerStyle={styles.scroll}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backRow} accessibilityRole="button">
          <HeroIcon icon={ArrowLeftIcon} size={20} color={brand.textPrimary} />
          <AppText variant="label">Voltar</AppText>
        </Pressable>

        <View style={styles.header}>
          <AppText variant="titleLg">{title ?? template.name}</AppText>
          {vehicleLabel ? (
            <AppText variant="bodySm" color="textSecondary">Veículo: {vehicleLabel}</AppText>
          ) : null}
          {bookingCode ? (
            <AppText variant="bodySm" color="textMuted">{bookingCode}</AppText>
          ) : null}
          {template.description ? (
            <AppText variant="bodySm" color="textSecondary">{template.description}</AppText>
          ) : null}
        </View>

        {items.map((item: ChecklistTemplateItem) => (
          <View 
            key={item.id} 
            onLayout={(e) => {
              itemLayouts.current[item.id] = e.nativeEvent.layout.y;
            }}
          >
            <ChecklistItemField
              item={item}
              draft={drafts[item.id] ?? { templateItemId: item.id, photoUris: [] }}
              disabled={submitting}
              error={errors[item.id]}
              onChange={(draft) => updateDraft(item.id, draft)}
              onAddPhoto={() => pickPhoto(item.id)}
              onRemovePhoto={(photoIndex) => removePhoto(item.id, photoIndex)}
            />
          </View>
        ))}

        <AppInput
          label="Observações gerais"
          value={observations}
          onChangeText={setObservations}
          placeholder="Opcional"
          editable={!submitting}
        />

        <AppButton
          label={submitting ? 'Enviando…' : 'Enviar checklist'}
          variant="primary"
          size="lg"
          isLoading={submitting}
          onPress={handleSubmit}
        />

        <AppButton
          label="Cancelar"
          variant="secondary"
          size="md"
          disabled={submitting}
          onPress={() => navigation.goBack()}
        />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xxl,
  },
  backRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  header: {
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
});
