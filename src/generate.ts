import ical, { escape, foldLines } from 'ical-generator';
import { createEvents } from './helper';
import { validate } from './validate';

const eventUrlLine = /^URL;VALUE=URI:[^\r\n]*(?:\r\n[ \t][^\r\n]*)*/gm;

const encodeUrl = (url?: string) =>
  url?.replace(/[^A-Za-z0-9._~:/?#[\]@!$&'()*+,;=%-]|%(?![0-9A-Fa-f]{2})/gu, encodeURIComponent);

export const generate = (
  data: Parameters<typeof createEvents>[0],
  options?: Parameters<typeof createEvents>[1]
) => {
  validate(data);

  const calendar = ical({
    name: data.title && escape(data.title, false),
    url: encodeUrl(data.url),
  });

  createEvents(data, options).forEach((event) => {
    calendar.createEvent({ ...event, url: encodeUrl(event.url ?? undefined) });
  });

  // ical-generator applies TEXT escaping to event URLs. Undo it after unfolding each URL.
  const ics = calendar.toString().replace(eventUrlLine, (line) => {
    if (!line.includes('\\')) return line;

    const unfolded = line.replace(/\r\n[ \t]/g, '');
    return foldLines(unfolded.replace(/\\([,;])/g, '$1'));
  });
  return ics.endsWith('\r\n') ? ics : `${ics}\r\n`;
};
