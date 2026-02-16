import ical, { ICalCalendarMethod } from 'ical-generator';
import { TIMEZONE } from './config';
import { createEvents } from './helper';

export const generate = (
  data: Parameters<typeof createEvents>[0],
  options?: Parameters<typeof createEvents>[1]
) => {
  const calendar = ical({
    name: data.title,
    url: data.url,
  });

  calendar.method(ICalCalendarMethod.PUBLISH);
  calendar.timezone(TIMEZONE);

  createEvents(data, options).forEach((event) => {
    calendar.createEvent(event);
  });

  return calendar.toString()
};
