/**
 * Tipos das respostas da API Rails (Travel Core).
 *
 * Espelham os JSON retornados pelos endpoints /v1/* do Postman.
 * Usados como camada intermediária — os mappers convertem para
 * os tipos de domínio do app (Ride, DriverProfile, etc.).
 */

// ── Auth ───────────────────────────────────────────────────────────

/** POST /v1/auth/token */
export type ApiTokenResponse = {
  access_token: string;
  expires_at: string; // ISO datetime
};

/** GET /v1/auth/validate (Bearer) */
export type ApiValidateResponse = {
  valid: boolean;
};

/** GET /v1/auth/password_public_key (Bearer) */
export type ApiPasswordPublicKeyResponse = {
  public_key_pem: string;
};

// ── Users ──────────────────────────────────────────────────────────

export type ApiProfilePicture = {
  attached: boolean;
  filename?: string;
  content_type?: string;
  byte_size?: number;
  url?: string;
};

/** GET /v1/users/:id, GET /v1/users */
export type ApiUserResponse = {
  id: number;
  email: string;
  driver_app_access_id?: string | null;
  driver_app_id?: string | null;
  driver_lat?: number | null;
  driver_lon?: number | null;
  profile_picture?: ApiProfilePicture;
  created_at: string;
  updated_at: string;
};

/** POST /v1/users/login → { user: ApiUserResponse } */
export type ApiLoginResponse = {
  user: ApiUserResponse;
};

// ── Employees ──────────────────────────────────────────────────────

export type ApiEmployeeRole = {
  id: number;
  name: string;
  description?: string | null;
  color?: string | null;
  status: boolean;
  default_role: boolean;
  created_at: string;
  updated_at: string;
};

/** GET /v1/employees/:id */
export type ApiEmployeeResponse = {
  id: number;
  user_id?: number | null;
  employee_role_id: number;
  full_name: string | null;
  email: string | null;
  phone_number: string | null;
  second_phone_number: string | null;
  address: string | null;
  number: string | null;
  complement: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  zip_code: string | null;
  birth_date: string | null;
  nationality: string | null;
  gender: string;
  document_type: string;
  document_number: string | null;
  document_expiration_date: string | null;
  document_issuing_country: string | null;
  hiring_date: string | null;
  hiring_type: string;
  hiring_status: string;
  driver_type: string;
  driver_license_number: string | null;
  driver_license_category: string;
  driver_license_expiration_date: string | null;
  monthly_salary_in_cents: number | null;
  daily_salary_in_cents: number | null;
  airport_reception_max_services_per_day: number | null;
  airport_reception_value_per_service_in_cents: number | null;
  bank_name: string | null;
  bank_agency_number: string | null;
  bank_account_number: string | null;
  pix_key_type: string;
  pix_key: string | null;
  corporate_name: string | null;
  corporate_trade_name: string | null;
  corporate_document_number: string | null;
  corporate_state_registration: string | null;
  corporate_municipal_registration: string | null;
  ctps_number: string | null;
  ctps_serial: string | null;
  ctps_state: string | null;
  ctps_pis_number: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone_number: string | null;
  observations: string | null;
  status: boolean;
  created_at: string;
  updated_at: string;
  employee_role?: ApiEmployeeRole;
  user?: ApiUserResponse | null;
};

// ── Customers ──────────────────────────────────────────────────────

export type ApiCustomerVehicleType = {
  id: number;
  name: string;
  category?: string | null;
};

export type ApiCustomerResponse = {
  id: number;
  name: string | null;
  email?: string | null;
  phone_number?: string | null;
  image?: ApiProfilePicture | null;
  vehicle_type?: ApiCustomerVehicleType | null;
  customer_type?: string | null;
  customer_origin?: string | null;
  gender?: string | null;
  active?: boolean | null;
  vip?: boolean | null;
  observations?: string | null;
  created_at: string;
  updated_at: string;
};

// ── Vehicle Types & Vehicles ───────────────────────────────────────

export type ApiVehicleTypeResponse = {
  id: number;
  name: string;
  description?: string | null;
  seats?: number | null;
  baggage_capacity?: number | null;
  category?: string | null;
  permmited_categories?: string[] | null;
  status: boolean;
  created_at: string;
  updated_at: string;
};

export type ApiVehicleResponse = {
  id: number;
  license_plate: string;
  employee_id?: number | null;
  vehicle_type_id: number;
  nickname?: string | null;
  brand?: string | null;
  model?: string | null;
  year?: number | null;
  disponibility?: string | null;
  fuel_type?: string | null;
  property_type?: string | null;
  status: boolean;
  created_at: string;
  updated_at: string;
  vehicle_type?: ApiVehicleTypeResponse | null;
};

// ── Booking Routes ─────────────────────────────────────────────────

/** GET /v1/booking_routes/:id */
export type ApiBookingRouteResponse = {
  id: number;
  booking_id: number;
  route_type: string; // "main" | "return" | ...
  route_group: string; // "pickup" | "dropoff" | "stopping_point"
  zipcode: string | null;
  address: string | null;
  number: string | null;
  complement: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  lat: number | null;
  lon: number | null;
  boarding_time: string | null;
  way_back_time: string | null;
  flight_number: string | null;
  flight_company: string | null;
  created_at: string;
  updated_at: string;
};

// ── Bookings ───────────────────────────────────────────────────────

export type ApiBookingCustomer = {
  id: number;
  name: string | null;
  email?: string | null;
  phone_number?: string | null;
  image?: ApiProfilePicture | null;
  vehicle_type?: ApiCustomerVehicleType | null;
};

export type ApiBookingEmployee = {
  id: number;
  full_name?: string | null;
  phone_number?: string | null;
};

export type ApiBookingVehicle = {
  id: number;
  nickname?: string | null;
  license_plate?: string | null;
  brand?: string | null;
  model?: string | null;
  vehicle_type?: ApiVehicleTypeResponse | null;
};

/** GET /v1/bookings/:id, GET /v1/bookings */
export type ApiBookingResponse = {
  id: number;
  code?: string | null;
  customer_id: number;
  employee_id: number;
  vehicle_id: number;
  passengers: number | null;
  baggages: number | null;
  status: string | null;
  service_type: string | null;
  booking_origin: string | null;
  include_way_back: boolean | null;
  partner: string | null;
  external_reference: string | null;
  pricing_type: string;
  price_across_in_cents: number | null;
  estimated_hours: number | null;
  estimated_kilometers: number | null;
  price_in_cents: number | null;
  way_back_price_in_cents: number | null;
  currency_type: string;
  payment_type: string;
  observation: string | null;
  special_orders: string | null;
  customer?: ApiBookingCustomer | null;
  employee?: ApiBookingEmployee | null;
  vehicle?: ApiBookingVehicle | null;
  booking_routes?: ApiBookingRouteResponse[];
  created_at: string;
  updated_at: string;
};
