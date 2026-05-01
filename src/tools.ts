import type { UtcDayRange } from './types.ts';

/**
 * Tools for the UptimeRobot API.
 * 
 * @see {@link https://uptimerobot.com/api/v3} Official API Documentation
 * @since 1.0.0
 * @category Tools
 */
export class UptimeRobotTools {
  /**
   * Builds UTC calendar day ranges for a given number of days and a given timestamp.
   * 
   * @param dayCount - The number of days to build the ranges for.
   * @param nowMs - The timestamp to build the ranges for.
   * 
   * @returns The UTC calendar day ranges.
   */
  buildUtcCalendarDayRanges(dayCount: number, nowMs: number = Date.now()): UtcDayRange[] {
    const now = new Date(nowMs);
    const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  
    return Array.from({ length: dayCount }, (_, index) => {
      const dayOffset = dayCount - 1 - index;
      const dayStart = todayUtc - dayOffset * 24 * 60 * 60 * 1000;
      const isToday = dayOffset === 0;
      const dayEnd = isToday ? nowMs : dayStart + 24 * 60 * 60 * 1000 - 1;
  
      return {
        date: new Date(dayStart).toISOString().slice(0, 10),
        from: new Date(dayStart).toISOString(),
        to: new Date(dayEnd).toISOString(),
      };
    });
  }
}
