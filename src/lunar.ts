import { Lunar, LunarYear, Solar } from 'lunar-javascript';
import { LUNAR_NEXT_YEARS, LUNAR_TIMEZONE } from './config';

const UNIX_EPOCH_JULIAN_DAY = 2440587.5;
const MILLISECONDS_PER_DAY = 86_400_000;

const lunarDateFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: LUNAR_TIMEZONE,
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
});

export function getLastLunarYear(): number {
  const parts = lunarDateFormatter.formatToParts(new Date());
  const year = Number(parts.find(part => part.type === 'year')?.value);
  const month = Number(parts.find(part => part.type === 'month')?.value);
  const day = Number(parts.find(part => part.type === 'day')?.value);
  return Solar.fromYmd(year, month, day).getLunar().getYear() + LUNAR_NEXT_YEARS;
}

export function getLunarOccurrences(start: string, lastYear: number) {
  // Julian days keep ISO dates aligned with the library's historical calendar.
  const startJulianDay = Date.parse(start) / MILLISECONDS_PER_DAY + UNIX_EPOCH_JULIAN_DAY;
  const lunar = Solar.fromJulianDay(startJulianDay).getLunar();
  const month = lunar.getMonth();
  const day = lunar.getDay();
  const occurrences: { date: string; year: number }[] = [];

  for (let year = lunar.getYear(); year <= lastYear; year++) {
    const lunarMonth = LunarYear.fromYear(year).getMonth(month);
    if (!lunarMonth || lunarMonth.getDayCount() < day) {
      continue;
    }

    const julianDay = Lunar.fromYmd(year, month, day).getSolar().getJulianDay();
    const date = new Date((julianDay - UNIX_EPOCH_JULIAN_DAY) * MILLISECONDS_PER_DAY)
      .toISOString().slice(0, 10);
    if (date >= start) {
      occurrences.push({ date, year });
    }
  }

  return occurrences;
}
