import ical from 'ical-generator';
import { createEvents } from './helper';
import { validate } from './validate';

export const generate = (
  data: Parameters<typeof createEvents>[0],
  options?: Parameters<typeof createEvents>[1]
) => {
  validate(data);

  const calendar = ical({
    name: data.title,
    url: data.url,
  });

  createEvents(data, options).forEach((event) => {
    calendar.createEvent(event);
  });

  return calendar.toString();
};
