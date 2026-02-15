import { Solar, Lunar } from 'lunar-javascript';

/**
 * Convert a Gregorian date to Lunar date
 * @param year - Gregorian year
 * @param month - Gregorian month (1-12)
 * @param day - Gregorian day (1-31)
 * @returns Lunar date object with year, month, day, and leap month info
 */
export function solarToLunar(date: { year: number, month: number, day: number }) {
  const solar = Solar.fromYmd(date.year, date.month, date.day);
  const lunar = solar.getLunar();
  return {
    year: lunar.getYear(),
    month: lunar.getMonth(),
    day: lunar.getDay(),
  };
}

/**
 * Convert a Lunar date to Gregorian date
 * @param year - Lunar year
 * @param month - Lunar month (1-12, negative for leap month)
 * @param day - Lunar day (1-30)
 * @returns Gregorian date object
 */
export function lunarToSolar(date: { year: number, month: number, day: number }): Date {
  const lunar = Lunar.fromYmd(date.year, date.month, date.day);
  const solar = lunar.getSolar();
  return new Date(solar.getYear(), solar.getMonth() - 1, solar.getDay());
}

/**
 * Convert a Lunar date to Gregorian date string (YYYY-MM-DD)
 * @param year - Lunar year
 * @param month - Lunar month (1-12, negative for leap month)
 * @param day - Lunar day (1-30)
 * @returns Gregorian date string in YYYY-MM-DD format
 */
export function lunarToSolarString(date: { year: number, month: number, day: number }): string {
  const solar = lunarToSolar(date);
  const y = solar.getFullYear();
  const m = String(solar.getMonth() + 1).padStart(2, '0');
  const d = String(solar.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Parse a date string and convert to Lunar
 * Supports both YYYY-MM-DD and MM-DD formats
 * For MM-DD format, uses current year or previous year if date has passed
 * @param dateStr - Date string in YYYY-MM-DD or MM-DD format
 * @returns Lunar date info
 */
export function parseDateToLunar(dateStr: string) {
  let year: number, month: number, day: number;

  if (dateStr.includes('-')) {
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      // YYYY-MM-DD format
      year = parseInt(parts[0], 10);
      month = parseInt(parts[1], 10);
      day = parseInt(parts[2], 10);
    } else if (parts.length === 2) {
      // MM-DD format - use current year
      const now = new Date();
      year = now.getFullYear();
      month = parseInt(parts[0], 10);
      day = parseInt(parts[1], 10);

      // If date has passed this year, use it as reference for conversion
      const currentDate = new Date(year, month - 1, day);
      if (currentDate < now) {
        // Date has passed, that's fine - we'll use this year as reference
      }
    } else {
      throw new Error(`Invalid date format: ${dateStr}`);
    }
  } else {
    throw new Error(`Invalid date format: ${dateStr}`);
  }

  return solarToLunar({ year, month, day });
}

/**
 * Generate Gregorian dates for a lunar date from the event start up to today, plus the next N years.
 * Only a start date is needed; all occurrences from start through now are filled, then next N years.
 * @param lunarDate - Lunar date (year, month, day) from parsing the event start
 * @param startDateStr - Event start in YYYY-MM-DD (occurrences before this are excluded)
 * @param nextYears - Number of years to generate after the current year
 * @returns Array of Gregorian date strings in YYYY-MM-DD format, sorted ascending
 */
export function generateLunarDatesFromStart(
  lunarDate: { year: number; month: number; day: number },
  startDateStr: string,
  nextYears: number
): string[] {
  const today = new Date();
  const todayLunar = solarToLunar({
    year: today.getFullYear(),
    month: today.getMonth() + 1,
    day: today.getDate(),
  });
  const endLunarYear = todayLunar.year + nextYears;
  const dates: string[] = [];

  for (let y = lunarDate.year; y <= endLunarYear; y++) {
    try {
      const dateStr = lunarToSolarString({
        year: y,
        month: lunarDate.month,
        day: lunarDate.day,
      });
      if (dateStr >= startDateStr) {
        dates.push(dateStr);
      }
    } catch {
      // Skip years where the lunar date doesn't exist (e.g., leap month)
    }
  }

  return dates.sort();
}
