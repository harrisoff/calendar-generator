export type RawCalendarSpec = {
  title: string;
  url?: string;
  events: {
    id: string;
    title: string;
    url?: string;
    start: string;
    end?: string;
    priority?: 'low' | 'normal' | 'high';
    version: number;
    repeating?: 'solar' | 'lunar' | 'solar-and-lunar';
  }[];
}
