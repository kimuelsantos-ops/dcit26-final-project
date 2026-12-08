// A "day" is a YYYY-MM-DD string (from the user's local date).
// Stored as a Date at UTC midnight so comparisons remain consistent.
function parseDay(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const d = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(d.getTime())) return null;
  // Ensure it is a valid calendar date (e.g. not 2026-02-31)
  return d.toISOString().slice(0, 10) === value ? d : null;
}

module.exports = { parseDay };
