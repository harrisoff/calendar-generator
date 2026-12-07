# Calendar Generator

`@harrisoff/calendar-generator` generates iCalendar (`.ics`) content for birthdays, anniversaries, and other annual all-day events. Events can repeat on the Gregorian calendar, the Chinese lunar calendar, or both.

## Install

```sh
npm install @harrisoff/calendar-generator
```

## Generate a calendar

Save this example as `birthdays.cjs` and run `node birthdays.cjs`. You can import the resulting `birthdays.ics` into your calendar app.

```js
const { writeFileSync } = require('node:fs');
const { generate, validate } = require('@harrisoff/calendar-generator');

const calendar = {
  title: 'Birthdays',
  events: [
    {
      title: 'Alex’s birthday',
      start: '1995-09-12',
      version: 0,
      repeating: 'solar-and-lunar',
    },
  ],
};

validate(calendar);

const ics = generate(calendar, {
  getTitle: (event, isLunar) => isLunar ? `${event.title} (lunar)` : event.title,
});

writeFileSync('birthdays.ics', ics, 'utf8');
```

## Repeat rules

| `repeating` | Result |
| --- | --- |
| `solar` (default) | One event with a yearly recurrence rule. |
| `lunar` | The generator converts the original Gregorian date to a Chinese lunar month and day, then emits an individual event for each matching year through 10 lunar years beyond the current lunar year. Years without that lunar date are skipped. |
| `solar-and-lunar` | Both sets of events. |

Use the original Gregorian date, including the year, for lunar birthdays and anniversaries so the generator picks the intended lunar month and day. For example, use the date of birth for a lunar birthday.

## API and input

- `generate(calendar, options?)` returns the iCalendar text. The optional `getTitle(event, isLunar)` callback sets the display title for each event.
- `validate(calendar)` throws if a lunar or combined event has a `start` or `end` string that fails the `YYYY-MM-DD` format check. Call it before `generate()` to check those strings.
- `RawCalendarSpec` is the exported TypeScript type for the input.

The calendar requires `title` and `events` and accepts an optional `url`. Each event requires `title`, `start`, and a numeric `version`, which maps to the iCalendar `SEQUENCE` field. Events also accept `repeating`, `url`, and `priority` (`low`, `normal`, or `high`). The optional `end` date applies to the Gregorian event. Each lunar occurrence is a single all-day event.
