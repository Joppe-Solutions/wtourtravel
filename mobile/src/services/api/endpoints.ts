import type {
  ApiBookingResponse,
  ApiBookingRouteResponse,
  ApiEmployeeResponse,
  ApiLoginResponse,
  ApiPasswordPublicKeyResponse,
  ApiTokenResponse,
  ApiUserResponse,
  ApiValidateResponse,
} from '@/types/api-types';
import type { Evidence, LatLng, NoShowReport } from '@/types/domain';

import {
  advanceUntilRouteComplete,
  driverCheckpointApi,
} from './driver-checkpoint-api';
import { httpClient } from './httpClient';

// ────────────────────────────────────────────────────────────────────────
// Auth — /v1/auth/*
// ────────────────────────────────────────────────────────────────────────

export type LoginRequest = {
  email: string;
  encryptedPassword: string;
};

export const authApi = {
  /**
   * POST /v1/auth/token
   * Obtém bearer token de integração usando client_id/client_secret.
   * Normalmente chamado automaticamente pelo httpClient, mas pode
   * ser usado explicitamente para forçar renovação.
   */
  token: (clientId: string, clientSecret: string) =>
    httpClient.post<ApiTokenResponse>('/v1/auth/token', {
      client_id: clientId,
      client_secret: clientSecret,
    }, { skipAuth: true }),

  /**
   * GET /v1/auth/validate
   * Valida se o bearer token atual ainda é válido.
   */
  validate: () =>
    httpClient.get<ApiValidateResponse>('/v1/auth/validate'),

  /**
   * GET /v1/auth/password_public_key
   * Retorna a chave pública RSA para criptografar senhas.
   * O app usa isso antes de enviar senhas ao Rails.
   */
  passwordPublicKey: () =>
    httpClient.get<ApiPasswordPublicKeyResponse>('/v1/auth/password_public_key'),
};

// ────────────────────────────────────────────────────────────────────────
// Users — /v1/users/*
// ────────────────────────────────────────────────────────────────────────

export const usersApi = {
  /**
   * POST /v1/users/login
   * Autentica o usuário (motorista) com email + senha criptografada.
   * Retorna o objeto do usuário logado.
   */
  login: (body: LoginRequest) =>
    httpClient.post<ApiLoginResponse>('/v1/users/login', {
      email: body.email,
      encrypted_password: body.encryptedPassword,
    }),

  /** GET /v1/users — lista todos os usuários */
  list: () =>
    httpClient.get<ApiUserResponse[]>('/v1/users'),

  /** GET /v1/users/:id */
  show: (id: number) =>
    httpClient.get<ApiUserResponse>(`/v1/users/${id}`),

  /** PATCH /v1/users/:id — atualizar perfil (ex: foto) */
  update: (id: number, body: Record<string, unknown>) =>
    httpClient.patch<ApiUserResponse>(`/v1/users/${id}`, body),

  /**
   * PATCH /v1/users/:id (multipart)
   * Upload de foto de perfil.
   */
  uploadProfilePicture: (id: number, formData: FormData) =>
    httpClient.patch<ApiUserResponse>(`/v1/users/${id}`, formData),
};

// ────────────────────────────────────────────────────────────────────────
// Employees — /v1/employees/*
// ────────────────────────────────────────────────────────────────────────

export const employeesApi = {
  /** GET /v1/employees */
  list: () =>
    httpClient.get<ApiEmployeeResponse[]>('/v1/employees'),

  /** GET /v1/employees/:id */
  show: (id: number) =>
    httpClient.get<ApiEmployeeResponse>(`/v1/employees/${id}`),

  /** PATCH /v1/employees/:id */
  update: (id: number, body: Record<string, unknown>) =>
    httpClient.patch<ApiEmployeeResponse>(`/v1/employees/${id}`, body),

  /** POST /v1/employees */
  create: (body: Record<string, unknown>) =>
    httpClient.post<ApiEmployeeResponse>('/v1/employees', body),
};

// ────────────────────────────────────────────────────────────────────────
// Bookings — /v1/bookings/*
// ────────────────────────────────────────────────────────────────────────

export const bookingsApi = {
  /** GET /v1/bookings — lista todas as reservas */
  list: () =>
    httpClient.get<ApiBookingResponse[]>('/v1/bookings'),

  /** GET /v1/bookings/:id */
  show: (id: number) =>
    httpClient.get<ApiBookingResponse>(`/v1/bookings/${id}`),

  /** PATCH /v1/bookings/:id — atualizar status, observações, etc. */
  update: (id: number, body: Record<string, unknown>) =>
    httpClient.patch<ApiBookingResponse>(`/v1/bookings/${id}`, body),

  /** POST /v1/bookings — criar reserva */
  create: (body: Record<string, unknown>) =>
    httpClient.post<ApiBookingResponse>('/v1/bookings', body),
};

// ────────────────────────────────────────────────────────────────────────
// Booking Routes — /v1/booking_routes/*
// ────────────────────────────────────────────────────────────────────────

export const bookingRoutesApi = {
  /** GET /v1/booking_routes */
  list: () =>
    httpClient.get<ApiBookingRouteResponse[]>('/v1/booking_routes'),

  /** GET /v1/booking_routes/:id */
  show: (id: number) =>
    httpClient.get<ApiBookingRouteResponse>(`/v1/booking_routes/${id}`),

  /** PATCH /v1/booking_routes/:id */
  update: (id: number, body: Record<string, unknown>) =>
    httpClient.patch<ApiBookingRouteResponse>(`/v1/booking_routes/${id}`, body),

  /** POST /v1/booking_routes */
  create: (body: Record<string, unknown>) =>
    httpClient.post<ApiBookingRouteResponse>('/v1/booking_routes', body),
};

// ────────────────────────────────────────────────────────────────────────
// Vehicle Types — /v1/vehicle_types/*
// ────────────────────────────────────────────────────────────────────────

export const vehicleTypesApi = {
  list: () =>
    httpClient.get<Array<{ id: number; name: string; category?: string }>>(
      '/v1/vehicle_types',
    ),
  show: (id: number) =>
    httpClient.get<{ id: number; name: string; category?: string }>(
      `/v1/vehicle_types/${id}`,
    ),
};

// ────────────────────────────────────────────────────────────────────────
// Vehicles — /v1/vehicles/*
// ────────────────────────────────────────────────────────────────────────

export const vehiclesApi = {
  list: () =>
    httpClient.get<Array<{
      id: number;
      employee_id?: number | null;
      license_plate: string;
      nickname?: string;
      model?: string;
      brand?: string;
      status?: boolean;
    }>>('/v1/vehicles'),
  show: (id: number) =>
    httpClient.get<{
      id: number;
      license_plate: string;
      nickname?: string;
      model?: string;
    }>(`/v1/vehicles/${id}`),
};

// ────────────────────────────────────────────────────────────────────────
// Ride lifecycle — /v1/driver/bookings/:id/checkpoints
// ────────────────────────────────────────────────────────────────────────

const parseBookingId = (bookingId: string): number => Number(bookingId);

export const rideLifecycleApi = {
  startRide: (bookingId: string, coords: LatLng) =>
    driverCheckpointApi.start(parseBookingId(bookingId), coords),

  /** Etapa local — a API exige evidência ao iniciar embarque; sync ocorre em confirmBoarding. */
  arrivePickup: (_bookingId: string, _coords: LatLng) => Promise.resolve(),

  confirmBoarding: async (bookingId: string, coords: LatLng, evidence: Evidence) => {
    const id = parseBookingId(bookingId);
    await driverCheckpointApi.advance(id, {
      finishedLat: coords.latitude,
      finishedLon: coords.longitude,
      evidenceUris: evidence.fileUris,
    });
    await driverCheckpointApi.advance(id, {
      finishedLat: coords.latitude,
      finishedLon: coords.longitude,
    });
  },

  /** Finaliza embarque do passageiro e inicia deslocamento ao desembarque. */
  arriveDropoff: (bookingId: string, coords: LatLng) =>
    driverCheckpointApi.advance(parseBookingId(bookingId), {
      finishedLat: coords.latitude,
      finishedLon: coords.longitude,
    }),

  complete: async (bookingId: string, coords: LatLng, evidence: Evidence) => {
    await advanceUntilRouteComplete(parseBookingId(bookingId), coords, {
      initialEvidenceUris: evidence.fileUris,
    });
  },

  finishHourly: async (bookingId: string, coords: LatLng) => {
    await advanceUntilRouteComplete(parseBookingId(bookingId), coords);
  },

  /** Reportar no-show na API operacional */
  reportNoShow: async (bookingId: string, report: NoShowReport) => {
    const formData = new FormData();
    formData.append('reason', report.reason);
    if (report.notes) formData.append('notes', report.notes);
    formData.append('reported_at', report.reportedAt);
    if (report.coords) {
      formData.append('lat', String(report.coords.latitude));
      formData.append('lon', String(report.coords.longitude));
    }
    await httpClient.post(
      `/v1/driver/bookings/${parseBookingId(bookingId)}/no-show`,
      formData,
      driverOpts,
    );
  },
};
