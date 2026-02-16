import crypto from 'node:crypto';
import dayjs from 'dayjs';
import { ICalEventData, ICalEventRepeatingFreq, ICalEventStatus, ICalEventTransparency } from 'ical-generator';
import { LUNAR_NEXT_YEARS } from './config';
import { parseDateToLunar, generateLunarDatesFromStart } from './lunar';
import type { RawCalendarSpec } from './types';

/**
 * 
 * @param date Date of the event in YYYY-MM-DD format
 * @param title Title of the event
 * @param index Index of the event among the same title and date
 * @returns 
 */
const createUid = (date: string, title: string, index: number) => {
  const hash = crypto.createHash('md5').update(`${date}-${title}-${index}`).digest('hex');
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-${hash.slice(12, 16)}-${hash.slice(16, 20)}-${hash.slice(20, 32)}`;
}

const createBaseEvent = (
  {
    id,
    start: _start,
    end: _end,
    attachments,
    busystatus,
    categories,
    description,
    summary,
    ...rest
  }: Omit<ICalEventData, 'start' | 'end' | 'attachments' | 'busystatus' | 'categories' | 'description'> & {
    start: Date;
    end?: Date;
    /**
     * @deprecated use url instead
     */
    attachments?: ICalEventData['attachments'];
    /**
     * @deprecated use transparency instead
     */
    busystatus?: ICalEventData['busystatus'];
    /**
     * @deprecated APPs often ignore this
     */
    categories?: ICalEventData['categories'];
    /**
     * @deprecated use summary (title), we hardly need description (detail)
     */
    description?: ICalEventData['description'];
  }
): ICalEventData => {
  const getTime = (): Pick<ICalEventData, 'start' | 'end'> => {
    if (!_end || dayjs(_start).isSame(dayjs(_end))) {
      return {
        start: dayjs(_start as Date).format('YYYY-MM-DD'),
      }
    }

    return {
      start: dayjs(_start as Date).format('YYYY-MM-DD'),
      end: dayjs(_end as Date).format('YYYY-MM-DD'),
    }
  }
  const { start, end } = getTime();

  const getSummarySuffix = () => {
    if (!end) {
      return start
    }
    return `${start}~${end}`
  }

  return {
    ...rest,
    id,
    summary: `${summary} (${getSummarySuffix()})`,
    start,
    end,
    transparency: ICalEventTransparency.TRANSPARENT,
    allDay: true,
    status: ICalEventStatus.CONFIRMED,
  }
}

/**
 * Process a lunar event: one start date only. Generates all occurrences from
 * start through today, plus the next N years.
 */
const createLunarEvents = (
  event: {
    title: string;
    start: string;
    url?: string;
    version: number;
    priority: number | undefined;
  },
): ICalEventData[] => {
  const { title: _title, start, url, version, priority } = event;
  const lunarDate = parseDateToLunar(start);
  const gregorianDates = generateLunarDatesFromStart(
    lunarDate,
    start,
    LUNAR_NEXT_YEARS
  );

  const title = _title + '（农历）';

  return gregorianDates.map((dateStr, index) =>
    createBaseEvent({
      id: createUid(dateStr, title, index),
      sequence: version,
      start: dayjs(dateStr).toDate(),
      summary: title,
      url,
      priority,
    })
  );
};

export const createEvents = (json: RawCalendarSpec): ICalEventData[] =>
  json.events.reduce<ICalEventData[]>((events, { title, start, end, url, priority: _priority, version, repeating = 'solar' }) => {
    const getPriority = () => {
      switch (_priority) {
        case 'low':
          return 9;
        case 'normal':
          return 5;
        case 'high':
          return 1;
        default:
          return undefined;
      }
    };
    const priority = getPriority();

    if (repeating === 'solar' || repeating === 'solar-and-lunar') {
      events.push(
        createBaseEvent({
          id: createUid(start, title, 0),
          sequence: version,
          start: dayjs(start).toDate(),
          end: end ? dayjs(end).toDate() : undefined,
          summary: title,
          repeating: { freq: ICalEventRepeatingFreq.YEARLY },
          url,
          priority,
        })
      )
    }

    if (repeating === 'lunar' || repeating === 'solar-and-lunar') {
      events.push(
        ...createLunarEvents(
          { title, start, url, priority, version },
        )
      )
    }

    return events;
  }, []);
