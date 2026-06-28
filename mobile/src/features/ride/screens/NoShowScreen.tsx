import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton, AppCard, AppInput, AppText } from '@/components/base';
import { useRideState } from '@/features/ride/hooks/useRideState';
import { getCurrentLocation } from '@/services/location';
import { colors, radii, spacing } from '@theme';
import { NoShowReason, NoShowReport } from '@/types/domain';
import { RootStackParamList } from '@/navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'NoShow'>;

const REASONS: { id: NoShowReason; label: string; description: string }[] = [
  {
    id: 'flight_delayed',
    label: 'Voo atrasado',
    description: 'Aguardamos no ponto e o voo do passageiro tinha grande atraso.',
  },
  {
    id: 'customer_no_show',
    label: 'Cliente não apareceu',
    description: 'Sem resposta após contato e tempo de espera mínimo cumprido.',
  },
  {
    id: 'wrong_address',
    label: 'Endereço incorreto',
    description: 'O endereço de embarque informado não corresponde à localização real.',
  },
  {
    id: 'duplicated_booking',
    label: 'Reserva duplicada',
    description: 'O passageiro já foi atendido por outra reserva/equipe.',
  },
  {
    id: 'other',
    label: 'Outro motivo',
    description: 'Descreva o cenário no campo de observações abaixo.',
  },
];

export const NoShowScreen: React.FC<Props> = ({ navigation, route }) => {
  const { rideId } = route.params;
  const { send, ride } = useRideState();

  const [selected, setSelected] = useState<NoShowReason | null>(null);
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const canSubmit = useMemo(() => {
    if (!selected) return false;
    if (selected === 'other' && notes.trim().length < 5) return false;
    return !isSubmitting;
  }, [isSubmitting, notes, selected]);

  const handleSubmit = useCallback(async () => {
    if (!selected) return;
    setIsSubmitting(true);
    try {
      const fix = await getCurrentLocation().catch(() => null);
      const report: NoShowReport = {
        rideId,
        reason: selected,
        notes: notes.trim() || undefined,
        reportedAt: new Date().toISOString(),
        coords: fix ? { latitude: fix.latitude, longitude: fix.longitude } : undefined,
      };

      const result = send({ type: 'REPORT_NO_SHOW', report });
      if (!result.ok) {
        Alert.alert('Não foi possível enviar', result.reason);
        return;
      }
      navigation.replace('RideCompleted', { rideId, outcome: 'no_show_review' });
    } finally {
      setIsSubmitting(false);
    }
  }, [navigation, notes, rideId, selected, send]);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.header}>
            <AppText variant="overline" color="textMuted">
              Reserva {ride?.bookingCode ?? rideId}
            </AppText>
            <AppText variant="displayMd">Reportar No-Show</AppText>
            <AppText variant="bodyMd" color="textSecondary">
              Selecione o motivo e adicione observações. A corrida ficará em status de análise
              até a central concluir o caso.
            </AppText>
          </View>

          <View style={styles.options}>
            {REASONS.map((reason) => {
              const isSelected = selected === reason.id;
              return (
                <Pressable
                  key={reason.id}
                  onPress={() => setSelected(reason.id)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: isSelected }}
                >
                  <AppCard
                    variant="outlined"
                    radius="md"
                    padding="md"
                    style={[styles.optionCard, isSelected && styles.optionCardSelected]}
                  >
                    <View style={styles.optionHeader}>
                      <View style={[styles.radio, isSelected && styles.radioSelected]}>
                        {isSelected ? <View style={styles.radioDot} /> : null}
                      </View>
                      <AppText variant="titleSm">{reason.label}</AppText>
                    </View>
                    <AppText variant="bodySm" color="textSecondary" style={styles.optionDescription}>
                      {reason.description}
                    </AppText>
                  </AppCard>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.notesBlock}>
            <AppInput
              label={selected === 'other' ? 'Observações (obrigatório)' : 'Observações (opcional)'}
              placeholder="Conte como o atendimento aconteceu, contatos feitos, etc."
              value={notes}
              onChangeText={setNotes}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              style={styles.notesInput}
              helperText={
                selected === 'other'
                  ? 'Mínimo de 5 caracteres para enviar.'
                  : 'Quanto mais detalhes, mais rápida a análise da central.'
              }
            />
          </View>

          <View style={styles.actions}>
            <AppButton
              label="Cancelar"
              variant="ghost"
              size="lg"
              onPress={() => navigation.goBack()}
              style={styles.cancelButton}
            />
            <AppButton
              label="Enviar para análise"
              variant="primary"
              size="lg"
              fullWidth
              isLoading={isSubmitting}
              disabled={!canSubmit}
              onPress={handleSubmit}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  scroll: {
    padding: spacing.xl,
    paddingBottom: spacing.xxxl,
  },
  header: {
    gap: spacing.xs,
    marginBottom: spacing.xl,
  },
  options: {
    gap: spacing.sm,
  },
  optionCard: {
    gap: spacing.xs,
  },
  optionCardSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  optionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  optionDescription: {
    paddingLeft: 28,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: radii.pill,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: {
    borderColor: colors.primary,
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
  },
  notesBlock: {
    marginTop: spacing.xl,
  },
  notesInput: {
    minHeight: 96,
    paddingVertical: spacing.sm,
  },
  actions: {
    marginTop: spacing.xxl,
    gap: spacing.sm,
  },
  cancelButton: {
    alignSelf: 'center',
  },
});
