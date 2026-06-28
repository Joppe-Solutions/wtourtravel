import React, { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { AppButton, AppCard, AppText, SlideButton } from '@/components/base';
import { EVIDENCE_PHOTOS_REQUIRED } from '@/features/ride/constants';
import { usePendingChecklists } from '@/features/checklist/hooks/usePendingChecklists';
import {
  buildChecklistBlockMessage,
  findBlockingBeforeRide,
  findMandatoryJourneyStart,
} from '@/features/checklist/utils/checklistGuards';
import { enqueueMutation } from '@/services/api';
import { getLocationOptional } from '@/services/location';
import { RootStackParamList } from '@/navigation/types';
import { useBrandColors } from '@/theme/brandStore';
import { radii, shadows, spacing } from '@theme';
import type { PendingChecklist } from '@/types/checklist';

import { useRideState, type RideIntent } from '../hooks/useRideState';
import { RideStepFocus } from './RideStepFocus';
import { RideTimeline } from './RideTimeline';

type RideCardProps = {
  onTriggerEvidence: () => void;
  onOpenNoShow: () => void;
  onOpenExternalNav: () => void;
  showNavigateAction?: boolean;
};

export const RideCard: React.FC<RideCardProps> = ({
  onTriggerEvidence,
  onOpenNoShow,
  onOpenExternalNav,
  showNavigateAction = true,
}) => {
  const brand = useBrandColors();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { ride, state, nextIntent, send, stepsForUI, stepProgress, isTerminal } = useRideState();
  const { pending } = usePendingChecklists();
  const [showAllSteps, setShowAllSteps] = useState(false);

  const openChecklist = useCallback(
    (item: PendingChecklist) => {
      navigation.navigate('ChecklistFill', {
        checklistTemplateId: item.checklistTemplateId,
        vehicleId: item.vehicleId,
        bookingId: item.bookingId,
        vehicleChecklistId: item.vehicleChecklistId,
        title: item.title,
        vehicleLabel: item.vehicleLabel,
        bookingCode: item.bookingCode ?? item.bookingLabel,
        templateJson: item.template ? JSON.stringify(item.template) : undefined,
      });
    },
    [navigation],
  );

  const ensureChecklistsForAction = useCallback(
    (type: RideIntent['type']): boolean => {
      if (type !== 'START_RIDE' || !ride) return true;

      const journeyBlock = findMandatoryJourneyStart(pending);
      if (journeyBlock) {
        Alert.alert('Checklist obrigatório', buildChecklistBlockMessage(journeyBlock), [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Preencher', onPress: () => openChecklist(journeyBlock) },
        ]);
        return false;
      }

      const rideBlock = findBlockingBeforeRide(pending, ride.id, ride.vehicleId);
      if (rideBlock) {
        Alert.alert('Checklist obrigatório', buildChecklistBlockMessage(rideBlock), [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Preencher', onPress: () => openChecklist(rideBlock) },
        ]);
        return false;
      }

      return true;
    },
    [openChecklist, pending, ride],
  );

  const openEvidenceFlow = useCallback(
    (intentType: 'OPEN_PICKUP_EVIDENCE' | 'OPEN_DROPOFF_EVIDENCE') => {
      const result = send({ type: intentType });
      if (!result.ok) {
        Alert.alert('Ação indisponível', result.reason);
        return;
      }
      onTriggerEvidence();
    },
    [onTriggerEvidence, send],
  );

  const sendWithLocation = useCallback(
    (
      type: Extract<
        RideIntent['type'],
        'START_RIDE' | 'ARRIVE_PICKUP' | 'ARRIVE_DROPOFF' | 'FINISH_HOURLY'
      >,
    ) => {
      if (!ride) return;
      if (!ensureChecklistsForAction(type)) return;

      const result = send({ type } as RideIntent);
      if (!result.ok) {
        Alert.alert('Ação indisponível', result.reason);
        return;
      }

      void getLocationOptional().then((fix) => {
        if (!fix) return;
        const coords = { latitude: fix.latitude, longitude: fix.longitude };
        switch (type) {
          case 'START_RIDE':
            enqueueMutation({ type: 'ride.start', rideId: ride.id, coords });
            break;
          case 'ARRIVE_PICKUP':
            enqueueMutation({ type: 'ride.arrive_pickup', rideId: ride.id, coords });
            break;
          case 'ARRIVE_DROPOFF':
            enqueueMutation({ type: 'ride.arrive_dropoff', rideId: ride.id, coords });
            break;
          case 'FINISH_HOURLY':
            enqueueMutation({ type: 'ride.finish_hourly', rideId: ride.id, coords });
            break;
        }
      });
    },
    [ensureChecklistsForAction, ride, send],
  );

  if (!ride) return null;

  const primaryPassenger = ride.passengers[0]?.fullName ?? 'Passageiro';
  const passengerCount = ride.passengers.length;

  const renderActionControl = () => {
    if (isTerminal) {
      return (
        <View style={styles.completedBlock}>
          <AppText variant="titleSm" color="success" align="center">
            {state === 'completed' ? 'Corrida concluída.' : 'Em análise (No-Show).'}
          </AppText>
          <AppText variant="bodySm" color="textMuted" align="center">
            Aguardando sincronização com a central.
          </AppText>
        </View>
      );
    }

    switch (nextIntent) {
      case 'START_RIDE':
        return (
          <SlideButton
            key="START_RIDE"
            label="Iniciar corrida"
            confirmLabel="Iniciando..."
            onSlideComplete={() => sendWithLocation('START_RIDE')}
          />
        );
      case 'ARRIVE_PICKUP':
        return (
          <SlideButton
            key="ARRIVE_PICKUP"
            label="Cheguei no embarque"
            confirmLabel="Registrando..."
            onSlideComplete={() => sendWithLocation('ARRIVE_PICKUP')}
          />
        );
      case 'OPEN_PICKUP_EVIDENCE':
        return (
          <SlideButton
            key="OPEN_PICKUP_EVIDENCE"
            label={`Fotos do embarque (${EVIDENCE_PHOTOS_REQUIRED})`}
            confirmLabel="Abrindo câmera..."
            onSlideComplete={() => openEvidenceFlow('OPEN_PICKUP_EVIDENCE')}
          />
        );
      case 'CONFIRM_BOARDING':
        return (
          <SlideButton
            key="CONFIRM_BOARDING"
            label={`Mais fotos (${EVIDENCE_PHOTOS_REQUIRED})`}
            confirmLabel="Abrindo câmera..."
            onSlideComplete={onTriggerEvidence}
          />
        );
      case 'ARRIVE_DROPOFF':
        return (
          <SlideButton
            key="ARRIVE_DROPOFF"
            label="Cheguei no desembarque"
            confirmLabel="Registrando..."
            onSlideComplete={() => sendWithLocation('ARRIVE_DROPOFF')}
          />
        );
      case 'OPEN_DROPOFF_EVIDENCE':
        return (
          <SlideButton
            key="OPEN_DROPOFF_EVIDENCE"
            label={`Fotos do desembarque (${EVIDENCE_PHOTOS_REQUIRED})`}
            confirmLabel="Abrindo câmera..."
            onSlideComplete={() => openEvidenceFlow('OPEN_DROPOFF_EVIDENCE')}
          />
        );
      case 'COMPLETE_RIDE':
        return (
          <SlideButton
            key="COMPLETE_RIDE"
            label={`Mais fotos (${EVIDENCE_PHOTOS_REQUIRED})`}
            confirmLabel="Abrindo câmera..."
            onSlideComplete={onTriggerEvidence}
          />
        );
      case 'FINISH_HOURLY':
        return (
          <SlideButton
            key="FINISH_HOURLY"
            label="Finalizar disposição"
            confirmLabel="Finalizando..."
            onSlideComplete={() => sendWithLocation('FINISH_HOURLY')}
          />
        );
      default:
        return null;
    }
  };

  const canReportNoShow =
    state === 'idle' || state === 'going_to_pickup' || state === 'arrived_pickup';

  return (
    <AppCard variant="elevated" radius="xl" padding="md" style={styles.card}>
      <View style={[styles.handle, { backgroundColor: brand.border }]} />

      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <AppText variant="overline" color="textMuted">
            Reserva {ride.bookingCode}
          </AppText>
          <AppText variant="titleMd" numberOfLines={1}>
            {primaryPassenger}
          </AppText>
          <View style={styles.metaRow}>
            <View style={[styles.metaChip, { backgroundColor: brand.surfaceMuted }]}>
              <AppText variant="label" color="textSecondary">
                {passengerCount} pax
              </AppText>
            </View>
            <View style={[styles.metaChip, { backgroundColor: brand.surfaceMuted }]}>
              <AppText variant="label" color="textSecondary">
                {ride.bagsCount} mala{ride.bagsCount === 1 ? '' : 's'}
              </AppText>
            </View>
            {ride.vehiclePlate ? (
              <View style={[styles.metaChip, { backgroundColor: brand.surfaceMuted }]}>
                <AppText variant="label" color="textSecondary">
                  {ride.vehiclePlate}
                </AppText>
              </View>
            ) : null}
          </View>
        </View>
      </View>

      <View style={[styles.divider, { backgroundColor: brand.border }]} />

      {showAllSteps ? (
        <ScrollView style={styles.expandedTimeline} nestedScrollEnabled showsVerticalScrollIndicator={false}>
          <RideTimeline steps={stepsForUI} />
        </ScrollView>
      ) : (
        <RideStepFocus
          ride={ride}
          state={state}
          steps={stepsForUI}
          stepIndex={stepProgress.current}
          totalSteps={stepProgress.total}
        />
      )}

      <Pressable
        onPress={() => setShowAllSteps((value) => !value)}
        hitSlop={8}
        style={styles.toggleSteps}
        accessibilityRole="button"
        accessibilityLabel={showAllSteps ? 'Ocultar etapas' : 'Ver todas as etapas'}
      >
        <AppText variant="label" color="primary">
          {showAllSteps ? 'Ocultar etapas' : `Ver todas as etapas (${stepProgress.total})`}
        </AppText>
      </Pressable>

      {canReportNoShow ? (
        <Pressable
          onPress={onOpenNoShow}
          style={[styles.noShowButton, { borderColor: brand.border }]}
          accessibilityRole="button"
          accessibilityLabel="Reportar No-Show"
        >
          <AppText variant="label" color="danger">
            Reportar No-Show
          </AppText>
        </Pressable>
      ) : null}

      <View style={styles.actionWrapper}>{renderActionControl()}</View>

      <View style={styles.secondaryActions}>
        {!isTerminal && showNavigateAction ? (
          <AppButton label="Abrir no GPS" variant="secondary" size="sm" onPress={onOpenExternalNav} />
        ) : null}
      </View>
    </AppCard>
  );
};

const styles = StyleSheet.create({
  card: {
    paddingTop: spacing.sm,
    ...shadows.lg,
  },
  expandedTimeline: {
    maxHeight: 140,
  },
  handle: {
    alignSelf: 'center',
    width: 44,
    height: 4,
    borderRadius: radii.pill,
    marginBottom: spacing.sm,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  metaChip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    borderRadius: radii.pill,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: spacing.md,
  },
  toggleSteps: {
    alignSelf: 'flex-start',
    marginTop: spacing.sm,
  },
  noShowButton: {
    alignSelf: 'stretch',
    alignItems: 'center',
    marginTop: spacing.sm,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  actionWrapper: {
    marginTop: spacing.md,
  },
  completedBlock: {
    paddingVertical: spacing.sm,
  },
  secondaryActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
});
