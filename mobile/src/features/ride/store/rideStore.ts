import { create } from 'zustand';

import {
  Evidence,
  LatLng,
  NoShowReport,
  Ride,
  RideEvent,
  RideStateName,
} from '@/types/domain';

import type { ApiDriverCheckpoint } from '@/services/api/driver-checkpoint-api';
import {
  buildTimelineFromCheckpoints,
  deriveRideStateFromCheckpoints,
} from '@/services/api/checkpoint-mapper';

export type RideStoreState = {
  ride: Ride | null;
  state: RideStateName;
  timeline: RideEvent[];
  evidences: Evidence[];
  noShow: NoShowReport | null;
};

export type RideStoreActions = {
  loadRide: (ride: Ride) => void;
  hydrateFromCheckpoints: (checkpoints: ApiDriverCheckpoint[]) => void;
  setState: (next: RideStateName, coords?: LatLng, meta?: Record<string, unknown>) => void;
  addEvidence: (evidence: Evidence) => void;
  setNoShow: (report: NoShowReport) => void;
  reset: () => void;
};

const initialState: RideStoreState = {
  ride: null,
  state: 'idle',
  timeline: [],
  evidences: [],
  noShow: null,
};

export const useRideStore = create<RideStoreState & RideStoreActions>((set) => ({
  ...initialState,

  loadRide: (ride) => {
    set((current) => {
      const isSameRide = current.ride?.id === ride.id;
      const hasProgress = isSameRide && current.state !== 'idle' && current.state !== 'completed';

      if (hasProgress) {
        return { ...current, ride };
      }

      return {
        ...initialState,
        ride,
        state: 'idle',
        timeline: [{ state: 'idle', at: new Date().toISOString() }],
      };
    });
  },

  hydrateFromCheckpoints: (checkpoints) => {
    set((current) => {
      if (!current.ride || !checkpoints.length) return current;

      const hasLocalProgress =
        current.state !== 'idle' && current.state !== 'completed' && current.timeline.length > 1;
      if (hasLocalProgress) return current;

      const nextState = deriveRideStateFromCheckpoints(checkpoints);
      const apiTimeline = buildTimelineFromCheckpoints(checkpoints).map((event) => ({
        state: event.state,
        at: event.at,
        meta: { description: event.description },
      }));

      return {
        ...current,
        state: nextState,
        timeline: [{ state: 'idle' as RideStateName, at: apiTimeline[0]?.at ?? new Date().toISOString() }, ...apiTimeline],
      };
    });
  },

  setState: (next, coords, meta) => {
    set((current) => ({
      state: next,
      timeline: [
        ...current.timeline,
        {
          state: next,
          at: new Date().toISOString(),
          coords,
          meta,
        },
      ],
    }));
  },

  addEvidence: (evidence) => {
    set((current) => ({
      evidences: [...current.evidences, evidence],
    }));
  },

  setNoShow: (report) => {
    set({ noShow: report });
  },

  reset: () => set({ ...initialState }),
}));
