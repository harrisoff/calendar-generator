import type { RawCalendarSpec } from './types';

const YYYY_MM_DD = /^\d{4}-\d{2}-\d{2}$/;

const isFullDate = (s: string): boolean => {
  return YYYY_MM_DD.test(s);
}

/**
 * Validates calendar data. Throws if any event has repeating "lunar" or
 * "solar-and-lunar" but start or end is not in YYYY-MM-DD format.
 */
export const validate = (calendar: RawCalendarSpec): void => {
  const errors: string[] = [];

  const calendarLabel = calendar.title;

  for (let i = 0; i < calendar.events.length; i++) {
    const event = calendar.events[i];
    const repeat = event.repeating ?? 'solar';

    if (repeat !== 'lunar' && repeat !== 'solar-and-lunar') continue;

    if (!isFullDate(event.start)) {
      errors.push(
        `[${calendarLabel}] The date of lunar events must be in YYYY-MM-DD format`
      );
    }
    if (event.end !== undefined && !isFullDate(event.end)) {
      errors.push(
        `[${calendarLabel}] The date of lunar events must be in YYYY-MM-DD format`
      );
    }
  }

  if (errors.length > 0) {
    throw new Error(
      'Calendar validation failed:\n' + errors.map((e) => `  - ${e}`).join('\n')
    );
  }
}
