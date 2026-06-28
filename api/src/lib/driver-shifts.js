/** Turnos de disponibilidade do motorista */
const DRIVER_SHIFTS = {
  t03_15: { label: '03h às 15h', startHour: 3, endHour: 15, crossesMidnight: false },
  t06_18: { label: '06h às 18h', startHour: 6, endHour: 18, crossesMidnight: false },
  t14_02: { label: '14h às 02h', startHour: 14, endHour: 2, crossesMidnight: true },
  t17_05: { label: '17h às 05h', startHour: 17, endHour: 5, crossesMidnight: true },
};

const VALID_SHIFT_CODES = Object.keys(DRIVER_SHIFTS);

function isValidShift(turno) {
  return VALID_SHIFT_CODES.includes(turno);
}

function getShiftLabel(turno) {
  return DRIVER_SHIFTS[turno]?.label ?? turno;
}

function toDateOnlyString(value) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseDateOnly(value) {
  if (!value) return null;
  const date = new Date(`${String(value).slice(0, 10)}T12:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function buildShiftWindow(availabilityDate, turno) {
  const shift = DRIVER_SHIFTS[turno];
  if (!shift) return null;

  const base = availabilityDate instanceof Date
    ? new Date(availabilityDate)
    : parseDateOnly(availabilityDate);
  if (!base) return null;

  const start = new Date(base);
  start.setHours(shift.startHour, 0, 0, 0);

  const end = new Date(base);
  if (shift.crossesMidnight) {
    end.setDate(end.getDate() + 1);
    end.setHours(shift.endHour, 0, 0, 0);
  } else {
    end.setHours(shift.endHour, 0, 0, 0);
  }

  return { start, end };
}

function datetimeInShift(pickupDateTime, availabilityDate, turno) {
  const window = buildShiftWindow(availabilityDate, turno);
  if (!window) return false;
  const pickup = new Date(pickupDateTime);
  if (Number.isNaN(pickup.getTime())) return false;
  return pickup >= window.start && pickup < window.end;
}

function datesToCheckForPickup(pickupDateTime) {
  const pickup = new Date(pickupDateTime);
  if (Number.isNaN(pickup.getTime())) return [];

  const dates = [toDateOnlyString(pickup)];
  const previous = new Date(pickup);
  previous.setDate(previous.getDate() - 1);
  dates.push(toDateOnlyString(previous));
  return [...new Set(dates.filter(Boolean))];
}

function pickupMatchesAvailability(pickupDateTime, disponibilidade) {
  if (!disponibilidade?.turno || !disponibilidade?.data) return false;
  const dispDate = toDateOnlyString(disponibilidade.data);
  const candidateDates = datesToCheckForPickup(pickupDateTime);
  if (!candidateDates.includes(dispDate)) return false;
  return datetimeInShift(pickupDateTime, disponibilidade.data, disponibilidade.turno);
}

function listShiftsForApi() {
  return VALID_SHIFT_CODES.map((code) => ({
    code,
    label: DRIVER_SHIFTS[code].label,
  }));
}

module.exports = {
  DRIVER_SHIFTS,
  VALID_SHIFT_CODES,
  isValidShift,
  getShiftLabel,
  toDateOnlyString,
  parseDateOnly,
  buildShiftWindow,
  datetimeInShift,
  pickupMatchesAvailability,
  listShiftsForApi,
};
