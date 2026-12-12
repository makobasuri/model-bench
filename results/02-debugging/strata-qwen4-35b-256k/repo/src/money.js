export const CENTS_PER_UNIT = 100;

export function roundHalfUp(value) {
  // Round half away from zero: exactly-.5 fractions round up (for positives).
  return value < 0 ? -Math.floor(-value + 0.5) : Math.floor(value + 0.5);
}

export function formatCents(cents) {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  const units = Math.floor(abs / CENTS_PER_UNIT);
  const rest = String(abs % CENTS_PER_UNIT).padStart(2, "0");
  return `${sign}$${units}.${rest}`;
}

export function assertIntegerCents(value, label) {
  if (!Number.isInteger(value) || value < 0) {
    throw new RangeError(`${label} must be a non-negative integer of cents`);
  }
}
