export interface GasReading {
  readingId: number;
  permitId: number;
  co: number | null;
  o2: number | null;
  h2s: number | null;
  ts: string;
}
