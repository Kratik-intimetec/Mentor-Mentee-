import { parseUtcDate } from './local-time';

/** Join is allowed when start ≤ now < end (end = start + duration). */
export function isWithinJoinWindow(
  startTimeUtc: string,
  durationMinutes: number,
  nowMs: number = Date.now()
): boolean {
  const startMs = parseUtcDate(startTimeUtc).getTime();
  if (Number.isNaN(startMs) || durationMinutes <= 0) {
    return false;
  }

  const endMs = startMs + durationMinutes * 60_000;
  return startMs <= nowMs && nowMs < endMs;
}

export function isOnlineMeeting(meetingType: string | null | undefined): boolean {
  return (meetingType ?? '').trim().toLowerCase() === 'online';
}

export function canJoinOnlineSession(
  meetingType: string | null | undefined,
  meetingLink: string | null | undefined,
  startTimeUtc: string,
  durationMinutes: number,
  nowMs: number = Date.now()
): boolean {
  if (!isOnlineMeeting(meetingType) || !meetingLink?.trim()) {
    return false;
  }

  return isWithinJoinWindow(startTimeUtc, durationMinutes, nowMs);
}
