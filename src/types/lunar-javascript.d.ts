declare module 'lunar-javascript' {
  export class Solar {
    static fromYmd(year: number, month: number, day: number): Solar;
    static fromJulianDay(day: number): Solar;
    getYear(): number;
    getMonth(): number;
    getDay(): number;
    getLunar(): Lunar;
    getJulianDay(): number;
    toFullString(): string;
  }

  export class Lunar {
    static fromYmd(year: number, month: number, day: number): Lunar;
    getYear(): number;
    getMonth(): number;
    getDay(): number;
    getSolar(): Solar;
    toFullString(): string;
  }

  export class LunarYear {
    static fromYear(year: number): LunarYear;
    getMonth(month: number): LunarMonth | null;
  }

  export class LunarMonth {
    getDayCount(): number;
  }
}
