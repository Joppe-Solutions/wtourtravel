export type LatLng = {
  latitude: number;
  longitude: number;
};

// ── Booking / Ride ─────────────────────────────────────────────────

/**
 * Tipos de serviço suportados pela API Rails.
 * Compatibilidade: point_to_point é aceito como alias de transfer_in.
 */
export type ServiceType =
  | 'transfer_in'
  | 'transfer_out'
  | 'city_tour'
  | 'by_the_hour'
  | 'point_to_point'; // alias legado → mapeado para transfer_in

export type BookingStatus =
  | 'draft'
  | 'requested'
  | 'scheduled'
  | 'finished'
  | 'registered'
  | 'confirmed'
  | 'in_progress'
  | 'achived'
  | 'canceled'
  | 'no_show'
  /** Legado — mapeado para canceled/achived na API */
  | 'cancelled'
  | 'completed'
  | 'pending';

export type RideStop = {
  id: string;
  label: string;
  address: string;
  coords: LatLng;
  order: number;
  city?: string;
  state?: string;
  /** Campos de voo (para pickups em aeroporto) */
  flightNumber?: string;
  flightCompany?: string;
  boardingTime?: string; // ISO
  /** Horário de retorno (volta inclusa). */
  wayBackTime?: string;
};

export type Passenger = {
  id: string;
  fullName: string;
  documentId?: string;
  phone?: string;
};

/**
 * Ride = representação mobile de um Booking da API Rails.
 *
 * Os mappers convertem ApiBookingResponse → Ride, extraindo
 * pickup/dropoff/stops dos booking_routes.
 */
export type Ride = {
  id: string;
  bookingCode: string;
  serviceType: ServiceType;
  scheduledAt: string; // ISO
  passengers: Passenger[];
  bagsCount: number;
  pickup: RideStop;
  dropoff?: RideStop; // ausente em "by_the_hour"
  stops?: RideStop[]; // stopping_points
  notes?: string;
  vehiclePlate?: string;
  vehicleModel?: string;
  status?: BookingStatus;
  passengerCount?: number;

  // Metadados da API (preservados para update/status)
  customerId?: number;
  employeeId?: number;
  vehicleId?: number;
  includeWayBack?: boolean;
  observation?: string;
  externalReference?: string;
  partner?: string;
  bookingOrigin?: string;
  estimatedKilometers?: number;
  estimatedHours?: number;
};

// ── Driver Profile ─────────────────────────────────────────────────

export type DriverProfile = {
  id: string;
  employeeId: number;
  userId: number;
  fullName: string;
  email?: string;
  phoneNumber?: string;
  licensePlate?: string;
  licenseNumber?: string;
  licenseCategory?: string;
  avatarUrl?: string;
  roleName?: string;
  roleColor?: string;
};

// ── Evidence ───────────────────────────────────────────────────────

export type EvidenceKind = 'pickup' | 'dropoff';

export type Evidence = {
  kind: EvidenceKind;
  /** Duas fotos obrigatórias por etapa (embarque / desembarque). */
  fileUris: string[];
  capturedAt: string; // ISO
  coords: LatLng;
  accuracyMeters?: number;
};

// ── No Show ────────────────────────────────────────────────────────

export type NoShowReason =
  | 'flight_delayed'
  | 'customer_no_show'
  | 'wrong_address'
  | 'duplicated_booking'
  | 'other';

export type NoShowReport = {
  rideId: string;
  reason: NoShowReason;
  notes?: string;
  reportedAt: string;
  coords?: LatLng;
};

// ── Ride State Machine ─────────────────────────────────────────────

export type RideStateName =
  | 'idle'
  | 'going_to_pickup'
  | 'arrived_pickup'
  | 'evidence_pickup'
  | 'passenger_onboard'
  | 'arrived_dropoff'
  | 'evidence_dropoff'
  | 'completed'
  | 'no_show_review';

export type RideEvent = {
  state: RideStateName;
  at: string; // ISO
  coords?: LatLng;
  meta?: Record<string, unknown>;
};
