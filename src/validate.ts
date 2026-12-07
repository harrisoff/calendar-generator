import type { RawCalendarSpec } from './types';

const YYYY_MM_DD = /^\d{4}-\d{2}-\d{2}$/;
const MAX_SEQUENCE = 2_147_483_647;

const isCalendarDate = (value: unknown): value is string => {
  if (typeof value !== 'string' || !YYYY_MM_DD.test(value) || value.startsWith('0000-')) {
    return false;
  }

  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

/**
 * Validates event IDs, date ranges, and versions before generation.
 */
export const validate = (calendar: RawCalendarSpec): void => {
  const errors: string[] = [];
  const eventIndexesById = new Map<string, number>();

  calendar.events.forEach((event, index) => {
    const label = `[${calendar.title}] events[${index}] (${event.title})`;
    const { id, start, end, version } = event;

    if (typeof id !== 'string' || id.trim() === '') {
      errors.push(`${label} id must be a non-empty string`);
    } else {
      const firstIndex = eventIndexesById.get(id);
      if (firstIndex === undefined) {
        eventIndexesById.set(id, index);
      } else {
        errors.push(`${label} duplicates id ${JSON.stringify(id)} from events[${firstIndex}]`);
      }
    }

    if (!Number.isInteger(version) || version < 0 || version > MAX_SEQUENCE) {
      errors.push(`${label} version must be an integer between 0 and ${MAX_SEQUENCE}`);
    }

    const validStart = isCalendarDate(start);
    if (!validStart) {
      errors.push(`${label} start must be a valid date in YYYY-MM-DD format`);
    }
    if (end !== undefined) {
      if (!isCalendarDate(end)) {
        errors.push(`${label} end must be a valid date in YYYY-MM-DD format`);
      } else if (validStart && end < start) {
        errors.push(`${label} end must be on or after start`);
      }
    }
  });

  if (errors.length > 0) {
    throw new Error(
      'Calendar validation failed:\n' + errors.map((e) => `  - ${e}`).join('\n')
    );
  }
}
