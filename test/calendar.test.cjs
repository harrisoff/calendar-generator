const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { join } = require('node:path');
const { test } = require('node:test');
const { generate, validate } = require('../dist');

const entry = join(__dirname, '../dist');
const instant = '2026-02-16T16:30:00Z';
const event = { id: 'test:event-1', title: 'Birthday', start: '2024-02-10', version: 0 };
const calendar = (...events) => ({ title: 'Calendar', events });

const generateAtLunarNewYear = (input, timezone = 'Asia/Shanghai') =>
  execFileSync(process.execPath, ['-e', `
    const { generate } = require(process.argv[1]);
    const NativeDate = Date;
    const anchor = NativeDate.parse(process.argv[2]);
    global.Date = class extends NativeDate {
      constructor(...args) {
        super(...(args.length ? args : [anchor]));
      }

      static now() {
        return anchor;
      }
    };
    process.stdout.write(generate(JSON.parse(process.argv[3])));
  `, entry, instant, JSON.stringify(input)], {
    encoding: 'utf8',
    env: { ...process.env, TZ: timezone },
  });

const eventBlocks = (ics) =>
  [...ics.matchAll(/BEGIN:VEVENT\r\n([\s\S]*?)END:VEVENT\r\n/g)].map(([, block]) => block);
const uids = (ics) => [...ics.matchAll(/^UID:([^\r\n]+)$/gm)].map(([, uid]) => uid);

test('writes the same all-day dates and UTC DTSTAMP across host timezones', () => {
  const input = calendar(
    { ...event, repeating: 'lunar' },
    { ...event, id: 'test:range', start: '2026-12-07', end: '2026-12-09' },
    { ...event, id: 'test:historical', start: '2011-12-30' },
  );
  const shanghai = generateAtLunarNewYear(input);

  for (const timezone of ['UTC', 'America/Los_Angeles', 'Pacific/Apia']) {
    assert.equal(generateAtLunarNewYear(input, timezone), shanghai, timezone);
  }
  assert.match(shanghai, /^DTSTAMP:20260216T163000Z$/m);
  assert.match(shanghai, /^DTSTART;VALUE=DATE:20360128$/m);
  assert.match(shanghai, /^DTSTART;VALUE=DATE:20111230$/m);
  assert.match(shanghai, /^DTSTART;VALUE=DATE:20261207\r\nDTEND;VALUE=DATE:20261209$/m);
  assert.doesNotMatch(shanghai, /^METHOD:/m);
  assert.equal(eventBlocks(shanghai).length, 15);
});

test('derives distinct UIDs for same-title events and stable UIDs after edits', () => {
  const solar = generate(calendar(event, { ...event, id: 'test:event-2' }));
  assert.equal(new Set(uids(solar)).size, 2);

  const combined = { ...event, repeating: 'solar-and-lunar' };
  const before = generateAtLunarNewYear(calendar(combined));
  const after = generateAtLunarNewYear(calendar({
    ...combined, title: 'Corrected birthday', start: '2023-01-23', version: 1,
  }));
  const beforeUids = uids(before);
  const [solarUid, addedLunarUid, ...retainedLunarUids] = uids(after);

  assert.equal(new Set(beforeUids).size, eventBlocks(before).length);
  assert.deepEqual([solarUid, ...retainedLunarUids], beforeUids);
  assert.ok(!beforeUids.includes(addedLunarUid));
  assert.match(after, /^SUMMARY:Corrected birthday$/m);
  assert.match(after, /^SEQUENCE:1$/m);
});

test('skips lunar years without the leap month', () => {
  const ics = generateAtLunarNewYear(calendar({
    ...event, start: '2023-03-22', repeating: 'lunar',
  }));
  assert.deepEqual(ics.match(/^DTSTART;VALUE=DATE:\d+$/gm), ['DTSTART;VALUE=DATE:20230322']);
});

test('both entry points reject invalid IDs and dates', () => {
  for (const check of [validate, generate]) {
    for (const id of [undefined, '', '  ']) {
      assert.throws(() => check(calendar({ ...event, id })), /id must be a non-empty string/);
    }
    assert.throws(() => check(calendar(event, event)), /events\[1\].*duplicates id.*events\[0\]/);

    for (const repeating of ['solar', 'lunar', 'solar-and-lunar']) {
      for (const start of ['02-28', '2026-02-30', '2026-13-01', '0000-01-01']) {
        assert.throws(() => check(calendar({ ...event, repeating, start })), /start must be a valid date/);
      }
      assert.throws(() => check(calendar({ ...event, repeating, end: '2024-02-30' })), /end must be a valid date/);
      assert.throws(() => check(calendar({ ...event, repeating, end: '2024-02-09' })), /end must be on or after start/);
    }
  }
});

test('keeps four-digit years and leaves the end unset for a one-day event', () => {
  const start = '0004-02-29';
  const ics = generate(calendar({ ...event, start, end: start }));
  assert.match(ics, /^DTSTART;VALUE=DATE:00040229$/m);
  assert.doesNotMatch(ics, /^DTEND/m);
  assert.match(ics, /^RRULE:FREQ=YEARLY$/m);
});

test('preserves the original ISO date for historical lunar events', () => {
  const ics = generateAtLunarNewYear(calendar({
    ...event, start: '1582-10-10', repeating: 'lunar',
  }));
  assert.match(eventBlocks(ics)[0], /^DTSTART;VALUE=DATE:15821010$/m);
});

test('keeps event metadata and custom titles', () => {
  const input = calendar({
    ...event, repeating: 'solar-and-lunar', version: 2, priority: 'high', url: 'https://example.com/event',
  });
  const ics = generate(input, { getTitle: (item, isLunar) => item.title + (isLunar ? ' lunar' : ' solar') });
  const [solar, lunar] = eventBlocks(ics);
  assert.match(solar, /^SUMMARY:Birthday solar$/m);
  assert.match(lunar, /^SUMMARY:Birthday lunar$/m);
  for (const block of [solar, lunar]) {
    assert.match(block, /^SEQUENCE:2$/m);
    assert.match(block, /^PRIORITY:1$/m);
    assert.match(block, /^URL;VALUE=URI:https:\/\/example\.com\/event$/m);
  }
});
