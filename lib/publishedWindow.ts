import type { EffectiveDay } from "@/lib/schedule";
import { addBusinessDays, businessDateFromKey, businessDateKey, businessDateTimeFromKeyAndTime } from "@/lib/timezone";

/**
 * Publishing a specific online slot authorizes its START, even when a service
 * finishes past ordinary closing. It must still be a working day, start
 * inside opening hours, fit within one calendar day, and not exceed 8 hours.
 * Callers separately check that the slot exists and is not booked or blocked.
 */
export function publishedWindowFitsDay(
  startAt: Date,
  endAt: Date,
  day: Pick<EffectiveDay, "isWorkingDay" | "startTime" | "endTime">
): boolean {
  if (!day.isWorkingDay || !Number.isFinite(startAt.getTime()) || !Number.isFinite(endAt.getTime())) return false;
  const durationMs = endAt.getTime() - startAt.getTime();
  if (durationMs <= 0 || durationMs > 8 * 60 * 60_000) return false;
  const key = businessDateKey(startAt);
  return (
    startAt >= businessDateTimeFromKeyAndTime(key, day.startTime) &&
    startAt < businessDateTimeFromKeyAndTime(key, day.endTime) &&
    endAt <= businessDateFromKey(addBusinessDays(key, 1))
  );
}
