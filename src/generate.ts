import ical, { ICalCalendarMethod } from 'ical-generator';
import { TIMEZONE } from './config';
import { createEvents } from './helper';
import type { RawCalendarSpec } from './types';

export const generate = (data: RawCalendarSpec) => {
  const calendar = ical({
    name: data.title,
    url: data.url,
  });

  calendar.method(ICalCalendarMethod.PUBLISH);
  calendar.timezone(TIMEZONE);

  createEvents(data).forEach((event) => {
    calendar.createEvent(event);
  });

  return calendar.toString()
};
