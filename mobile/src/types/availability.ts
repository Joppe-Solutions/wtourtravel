export type DriverShiftCode = 't03_15' | 't06_18' | 't14_02' | 't17_05';

export type DriverShiftOption = {
  code: DriverShiftCode;
  label: string;
};

export type DriverAvailabilityEntry = {
  id?: number;
  motoristaId?: number;
  data: string;
  turno: DriverShiftCode;
  turnoLabel: string;
  observacao: string | null;
  criadoEm?: string;
  atualizadoEm?: string;
};

export const DRIVER_SHIFTS: DriverShiftOption[] = [
  { code: 't03_15', label: '03h às 15h' },
  { code: 't06_18', label: '06h às 18h' },
  { code: 't14_02', label: '14h às 02h' },
  { code: 't17_05', label: '17h às 05h' },
];

export const shiftLabel = (code: DriverShiftCode): string =>
  DRIVER_SHIFTS.find((s) => s.code === code)?.label ?? code;
