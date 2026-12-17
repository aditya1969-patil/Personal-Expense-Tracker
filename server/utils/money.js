// Money helpers: amounts are stored as rupees with at most 2 decimals (paise).
export const round2 = (value) =>
  Math.round((Number(value) + Number.EPSILON) * 100) / 100;

// Returns a rounded positive amount, or null when invalid (NaN, <= 0, missing).
export const parsePositiveAmount = (value) => {
  if (value === undefined || value === null || value === "") return null;
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  return round2(amount);
};
