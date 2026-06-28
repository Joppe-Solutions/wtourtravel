import { useCallback, useMemo } from 'react';

import {
  Evidence,
  LatLng,
  NoShowReport,
  RideStateName,
} from '@/types/domain';
import { enqueueMutation } from '@/services/api';

import { HOURLY_COMPLETED_LABEL, RIDE_STEP_LABELS } from '../constants/checkpoint-labels';
import { useRideStore } from '../store/rideStore';

/** Intents disponíveis ao motorista. A UI apenas dispara intents;
 * a máquina de estados decide se a transição é permitida.
 */
export type RideIntent =
  | { type: 'START_RIDE'; coords?: LatLng }
  | { type: 'ARRIVE_PICKUP'; coords?: LatLng }
  | { type: 'OPEN_PICKUP_EVIDENCE' }
  | { type: 'CONFIRM_BOARDING'; evidence: Evidence }
  | { type: 'ARRIVE_DROPOFF'; coords?: LatLng }
  | { type: 'OPEN_DROPOFF_EVIDENCE' }
  | { type: 'COMPLETE_RIDE'; evidence: Evidence }
  | { type: 'FINISH_HOURLY'; coords?: LatLng }
  | { type: 'REPORT_NO_SHOW'; report: NoShowReport };

export type RideIntentType = RideIntent['type'];

export type GuardResult =
  | { ok: true }
  | { ok: false; reason: string };

/**
 * Transições legais por intent. Cada intent só é permitido a partir
 * de um conjunto restrito de estados de origem.
 */
const ALLOWED_TRANSITIONS: Record<RideIntentType, RideStateName[]> = {
  START_RIDE: ['idle'],
  ARRIVE_PICKUP: ['going_to_pickup'],
  OPEN_PICKUP_EVIDENCE: ['arrived_pickup', 'evidence_pickup'],
  CONFIRM_BOARDING: ['evidence_pickup'],
  ARRIVE_DROPOFF: ['passenger_onboard'],
  OPEN_DROPOFF_EVIDENCE: ['arrived_dropoff', 'evidence_dropoff'],
  COMPLETE_RIDE: ['evidence_dropoff'],
  FINISH_HOURLY: ['passenger_onboard'],
  REPORT_NO_SHOW: ['idle', 'going_to_pickup', 'arrived_pickup'],
};

const NEXT_STATE_BY_INTENT: Record<RideIntentType, RideStateName> = {
  START_RIDE: 'going_to_pickup',
  ARRIVE_PICKUP: 'arrived_pickup',
  OPEN_PICKUP_EVIDENCE: 'evidence_pickup',
  CONFIRM_BOARDING: 'passenger_onboard',
  ARRIVE_DROPOFF: 'arrived_dropoff',
  OPEN_DROPOFF_EVIDENCE: 'evidence_dropoff',
  COMPLETE_RIDE: 'completed',
  FINISH_HOURLY: 'completed',
  REPORT_NO_SHOW: 'no_show_review',
};

const TERMINAL_STATES: RideStateName[] = ['completed', 'no_show_review'];

const evaluateCanSend = (intent: RideIntentType): GuardResult => {
  const { ride, state } = useRideStore.getState();
  const isTerminal = TERMINAL_STATES.includes(state);

  if (!ride) {
    return { ok: false, reason: 'Nenhuma corrida carregada.' };
  }

  if (isTerminal) {
    return { ok: false, reason: 'Corrida finalizada — abra uma nova viagem.' };
  }

  const allowed = ALLOWED_TRANSITIONS[intent];
  if (!allowed.includes(state)) {
    return {
      ok: false,
      reason: `Ação "${intent}" indisponível no estado "${state}".`,
    };
  }

  if (intent === 'ARRIVE_DROPOFF' && ride.serviceType === 'by_the_hour') {
    return {
      ok: false,
      reason: 'Corridas "à disposição" finalizam via FINISH_HOURLY, não há desembarque fixo.',
    };
  }

  if (intent === 'COMPLETE_RIDE' && ride.serviceType === 'by_the_hour') {
    return {
      ok: false,
      reason: 'Corridas "à disposição" devem usar FINISH_HOURLY.',
    };
  }

  if (intent === 'FINISH_HOURLY' && ride.serviceType !== 'by_the_hour') {
    return {
      ok: false,
      reason: 'FINISH_HOURLY só se aplica a corridas "à disposição".',
    };
  }

  return { ok: true };
};

/**
 * Hook de máquina de estados da corrida ativa.
 *
 * Regras:
 * 1. Não há transição livre — todo avanço passa por `send(intent)`.
 * 2. Intents bloqueados em estados não permitidos retornam `{ ok: false, reason }`.
 * 3. Intents que avançam para evidência (boarding/complete) exigem o payload
 *    `evidence` com timestamp + coords, garantindo auditabilidade.
 * 4. `ARRIVE_DROPOFF` é proibido em corridas "by_the_hour"; usar `FINISH_HOURLY`.
 * 5. Estados terminais (`completed`, `no_show_review`) só saem via `reset()`.
 */
export const useRideState = () => {
  const ride = useRideStore((s) => s.ride);
  const state = useRideStore((s) => s.state);
  const timeline = useRideStore((s) => s.timeline);
  const evidences = useRideStore((s) => s.evidences);
  const noShow = useRideStore((s) => s.noShow);

  const setState = useRideStore((s) => s.setState);
  const addEvidence = useRideStore((s) => s.addEvidence);
  const setNoShow = useRideStore((s) => s.setNoShow);
  const loadRide = useRideStore((s) => s.loadRide);
  const hydrateFromCheckpoints = useRideStore((s) => s.hydrateFromCheckpoints);
  const resetStore = useRideStore((s) => s.reset);

  const isTerminal = TERMINAL_STATES.includes(state);

  /**
   * Verifica se um intent é executável no estado atual.
   * A UI deve usar esta função para habilitar/desabilitar controles
   * antes mesmo de tentar disparar a transição.
   */
  const canSend = useCallback(
    (intent: RideIntentType): GuardResult => evaluateCanSend(intent),
    [],
  );

  /**
   * Aplica o intent. Retorna o resultado do guard;
   * em caso de sucesso, registra na timeline.
   */
  const send = useCallback(
    (intent: RideIntent): GuardResult => {
      const guard = evaluateCanSend(intent.type);
      if (!guard.ok) return guard;

      const { ride: currentRide, state: currentState } = useRideStore.getState();
      const currentRideId = currentRide!.id;

      switch (intent.type) {
        case 'START_RIDE': {
          setState('going_to_pickup', intent.coords);
          if (intent.coords) {
            enqueueMutation({ type: 'ride.start', rideId: currentRideId, coords: intent.coords });
          }
          return { ok: true };
        }

        case 'ARRIVE_PICKUP': {
          setState('arrived_pickup', intent.coords);
          if (intent.coords) {
            enqueueMutation({
              type: 'ride.arrive_pickup',
              rideId: currentRideId,
              coords: intent.coords,
            });
          }
          return { ok: true };
        }

        case 'ARRIVE_DROPOFF': {
          setState('arrived_dropoff', intent.coords);
          if (intent.coords) {
            enqueueMutation({
              type: 'ride.arrive_dropoff',
              rideId: currentRideId,
              coords: intent.coords,
            });
          }
          return { ok: true };
        }

        case 'FINISH_HOURLY': {
          setState('completed', intent.coords);
          if (intent.coords) {
            enqueueMutation({
              type: 'ride.finish_hourly',
              rideId: currentRideId,
              coords: intent.coords,
            });
          }
          return { ok: true };
        }

        case 'OPEN_PICKUP_EVIDENCE':
        case 'OPEN_DROPOFF_EVIDENCE': {
          const next = NEXT_STATE_BY_INTENT[intent.type];
          if (currentState !== next) {
            setState(next);
          }
          return { ok: true };
        }

        case 'CONFIRM_BOARDING': {
          if (!intent.evidence) {
            return { ok: false, reason: 'Evidência de embarque é obrigatória.' };
          }
          addEvidence(intent.evidence);
          setState('passenger_onboard', intent.evidence.coords, {
            evidenceUris: intent.evidence.fileUris,
          });
          enqueueMutation({
            type: 'ride.confirm_boarding',
            rideId: currentRideId,
            evidence: intent.evidence,
          });
          return { ok: true };
        }

        case 'COMPLETE_RIDE': {
          if (!intent.evidence) {
            return { ok: false, reason: 'Evidência de desembarque é obrigatória.' };
          }
          addEvidence(intent.evidence);
          setState('completed', intent.evidence.coords, {
            evidenceUris: intent.evidence.fileUris,
          });
          enqueueMutation({
            type: 'ride.complete',
            rideId: currentRideId,
            evidence: intent.evidence,
          });
          return { ok: true };
        }

        case 'REPORT_NO_SHOW': {
          setNoShow(intent.report);
          setState('no_show_review', intent.report.coords, {
            reason: intent.report.reason,
          });
          enqueueMutation({
            type: 'ride.no_show',
            rideId: currentRideId,
            report: intent.report,
          });
          return { ok: true };
        }

        default:
          return { ok: false, reason: 'Intent não suportado.' };
      }
    },
    [addEvidence, setNoShow, setState],
  );

  /**
   * Etapas exibíveis na timeline da UI, com flags de status.
   * A ordem reflete o protocolo de atendimento.
   */
  const stepsForUI = useMemo(() => {
    const isHourly = ride?.serviceType === 'by_the_hour';
    const stopCount = ride?.stops?.length ?? 0;

    const base: { id: string; label: string; hidden?: boolean }[] = [
      { id: 'going_to_pickup', label: RIDE_STEP_LABELS.going_to_pickup },
      { id: 'arrived_pickup', label: RIDE_STEP_LABELS.arrived_pickup },
      { id: 'evidence_pickup', label: RIDE_STEP_LABELS.evidence_pickup },
      { id: 'passenger_onboard', label: RIDE_STEP_LABELS.passenger_onboard },
      ...Array.from({ length: stopCount }, (_, index) => ({
        id: `intermediate_${index + 1}`,
        label: `Parada ${index + 1}`,
        hidden: isHourly,
      })),
      { id: 'arrived_dropoff', label: RIDE_STEP_LABELS.arrived_dropoff, hidden: isHourly },
      { id: 'evidence_dropoff', label: RIDE_STEP_LABELS.evidence_dropoff, hidden: isHourly },
      {
        id: 'completed',
        label: isHourly ? HOURLY_COMPLETED_LABEL : RIDE_STEP_LABELS.completed,
      },
    ];

    const order = base.filter((s) => !s.hidden).map((s) => s.id);
    let currentIndex = state === 'idle' ? -1 : order.indexOf(state);

    if (currentIndex === -1 && state === 'passenger_onboard' && stopCount > 0) {
      const completedStops = Math.min(
        stopCount,
        timeline.filter((event) => event.meta?.description === 'going_to_intermediate_place').length,
      );
      if (completedStops < stopCount) {
        currentIndex = order.indexOf(`intermediate_${completedStops + 1}`);
      }
    }

    return base
      .filter((s) => !s.hidden)
      .map((step, index) => ({
        id: step.id,
        label: state === 'idle' && index === 0 ? RIDE_STEP_LABELS.idle : step.label,
        status: (state === 'idle'
          ? index === 0
            ? 'current'
            : 'pending'
          : currentIndex === -1
            ? 'pending'
            : index < currentIndex
              ? 'done'
              : index === currentIndex
                ? 'current'
                : 'pending') as 'done' | 'current' | 'pending',
      }));
  }, [ride?.serviceType, ride?.stops?.length, state, timeline]);

  const stepProgress = useMemo(() => {
    const currentIndex = Math.max(
      0,
      stepsForUI.findIndex((step) => step.status === 'current'),
    );
    return {
      current: currentIndex + 1,
      total: stepsForUI.length,
    };
  }, [stepsForUI]);

  /**
   * Próximo intent recomendado para a tela ativa (drive guidance).
   */
  const nextIntent = useMemo<RideIntentType | null>(() => {
    if (!ride || isTerminal) return null;

    const isHourly = ride.serviceType === 'by_the_hour';

    switch (state) {
      case 'idle':
        return 'START_RIDE';
      case 'going_to_pickup':
        return 'ARRIVE_PICKUP';
      case 'arrived_pickup':
        return 'OPEN_PICKUP_EVIDENCE';
      case 'evidence_pickup':
        return 'CONFIRM_BOARDING';
      case 'passenger_onboard':
        return isHourly ? 'FINISH_HOURLY' : 'ARRIVE_DROPOFF';
      case 'arrived_dropoff':
        return 'OPEN_DROPOFF_EVIDENCE';
      case 'evidence_dropoff':
        return 'COMPLETE_RIDE';
      default:
        return null;
    }
  }, [isTerminal, ride, state]);

  return {
    ride,
    state,
    timeline,
    evidences,
    noShow,
    isTerminal,
    canSend,
    send,
    stepsForUI,
    stepProgress,
    nextIntent,
    loadRide,
    hydrateFromCheckpoints,
    reset: resetStore,
  };
};

export type UseRideStateReturn = ReturnType<typeof useRideState>;
