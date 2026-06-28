import React from 'react';

import { useDriverLocationTracking } from '@/features/ride/hooks/useDriverLocationTracking';

/** Componente invisível — ativa o envio de GPS durante corrida. */
export const DriverLocationTracker: React.FC = () => {
  useDriverLocationTracking();
  return null;
};
