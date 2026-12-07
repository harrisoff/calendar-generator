# 日历生成器

`@harrisoff/calendar-generator` 用于生成 iCalendar（`.ics`）日历。适合生日、纪念日等每年重复的全天事件，支持按公历、农历或两种历法同时重复。

## 安装

```sh
npm install @harrisoff/calendar-generator
```

## 生成日历

将下面的示例保存为 `birthdays.cjs`，运行 `node birthdays.cjs`。生成的 `birthdays.ics` 可以导入日历应用。

```js
const { writeFileSync } = require('node:fs');
const { generate } = require('@harrisoff/calendar-generator');

const calendar = {
  title: '生日',
  events: [
    {
      id: '115a9337-53b3-4d24-975b-da7dd26cbf64',
      title: '小明的生日',
      start: '1995-09-12',
      version: 0,
      repeating: 'solar-and-lunar',
    },
  ],
};

const ics = generate(calendar, {
  getTitle: (event, isLunar) => isLunar ? event.title + '（农历）' : event.title,
});

writeFileSync('birthdays.ics', ics, 'utf8');
```

## 重复规则

| `repeating` | 生成结果 |
| --- | --- |
| `solar`（默认） | 一条按公历每年重复的事件。 |
| `lunar` | 将首次发生的公历日期换算成农历月日，再逐年换回公历，生成独立的全天事件。以 `Asia/Shanghai` 判断当前农历年，展开到之后第 10 个农历年。遇到没有该农历日期的年份会跳过。 |
| `solar-and-lunar` | 同时生成公历和农历事件。 |

设置农历生日或纪念日时，`start` 应填写事件首次发生的公历日期。例如，生日应填写实际出生日期，包含出生年份。

## API 和输入字段

- `generate(calendar, options?)` 校验输入并返回 iCalendar 文本。可选的 `getTitle(event, isLunar)` 回调用于自定义显示标题。
- `validate(calendar)` 可单独校验事件 ID、日期和版本，发现错误时会抛出异常。
- `RawCalendarSpec` 是输入的 TypeScript 类型。

日历需要 `title` 和 `events`，可选填 `url`。每个事件需要 `id`、`title`、`start` 和 `version`。`version` 必须是 0 到 2147483647 的整数，会写入 iCalendar 的 `SEQUENCE` 字段，修改事件时可递增。事件还可选填 `repeating`、`url`、`priority`（`low`、`normal`、`high`）和 `end`。

为每个事件分配并保存一个全局唯一的 `id`，例如 UUID。修改标题或日期时沿用这个 `id`。公历系列共享一个 UID，农历事件按发生的农历年份分别生成 UID。同一份日历输入中的 `id` 重复时会报错。

日期必须是有效的 `YYYY-MM-DD` 公历日期。`end` 适用于公历事件，必须等于或晚于 `start`。单日事件可省略 `end`。多日事件的 `end` 填事件结束后的第一天，例如覆盖 12 月 7 日、8 日时，`end` 填 12 月 9 日。每次农历事件都持续一天。
