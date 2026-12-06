/**
 * Helpers for <input type="datetime-local">, which works in the viewer's local
 * time without a timezone, while the database stores ISO (UTC) timestamps.
 */

/** ISO timestamp -> the "YYYY-MM-DDTHH:mm" string expected by datetime-local inputs. */
export function toDatetimeLocalValue(isoString: string | null): string {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const offsetMs = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

/** A datetime-local input's value -> ISO timestamp (null if empty or invalid). */
export function fromDatetimeLocalValue(localValue: string): string | null {
  if (!localValue) return null;
  const date = new Date(localValue);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}
