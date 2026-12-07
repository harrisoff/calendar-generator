import { createHash } from 'node:crypto';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import {
  ICalEventRepeatingFreq,
  ICalEventStatus,
  ICalEventTransparency,
  type ICalEventData,
} from 'ical-generator';
import { getLastLunarYear, getLunarOccurrences } from './lunar';
import type { RawCalendarSpec } from './types';

dayjs.extend(utc);

type Event = RawCalendarSpec['events'][number];

const priorities = { low: 9, normal: 5, high: 1 };

const createUid = (identity: [string, 'solar'] | [string, 'lunar', number]) =>
  createHash('sha256').update(JSON.stringify(identity)).digest('hex');

const toAllDayDate = (date: string) => dayjs.utc(new Date(date));

export const createEvents = (
  calendar: RawCalendarSpec,
  options?: {
    getTitle?: (event: Event, isLunar: boolean) => string;
  }
): ICalEventData[] => {
  const events: ICalEventData[] = [];
  let lastLunarYear: number | undefined;

  for (const event of calendar.events) {
    const { id, title, start, end, url, priority, version, repeating = 'solar' } = event;
    const common = {
      sequence: version,
      url,
      priority: priority === undefined ? undefined : priorities[priority],
      allDay: true,
      transparency: ICalEventTransparency.TRANSPARENT,
      status: ICalEventStatus.CONFIRMED,
    };

    if (repeating === 'solar' || repeating === 'solar-and-lunar') {
      events.push({
        ...common,
        id: createUid([id, 'solar']),
        start: toAllDayDate(start),
        end: end && end !== start ? toAllDayDate(end) : undefined,
        summary: options?.getTitle?.(event, false) ?? title,
        repeating: { freq: ICalEventRepeatingFreq.YEARLY },
      });
    }

    if (repeating === 'lunar' || repeating === 'solar-and-lunar') {
      lastLunarYear ??= getLastLunarYear();
      for (const { date, year } of getLunarOccurrences(start, lastLunarYear)) {
        events.push({
          ...common,
          id: createUid([id, 'lunar', year]),
          start: toAllDayDate(date),
          summary: options?.getTitle?.(event, true) ?? title,
        });
      }
    }
  }

  return events;
};
