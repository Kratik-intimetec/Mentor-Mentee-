import {
  canJoinOnlineSession,
  isOnlineMeeting,
  isWithinJoinWindow
} from './join-window';

describe('join-window', () => {
  const start = '2026-06-01T10:00:00.000Z';
  const startMs = Date.parse(start);

  it('isWithinJoinWindow is half-open [start, end)', () => {
    expect(isWithinJoinWindow(start, 30, startMs - 1)).toBeFalse();
    expect(isWithinJoinWindow(start, 30, startMs)).toBeTrue();
    expect(isWithinJoinWindow(start, 30, startMs + 15 * 60_000)).toBeTrue();
    expect(isWithinJoinWindow(start, 30, startMs + 30 * 60_000)).toBeFalse();
  });

  it('isOnlineMeeting is case-insensitive', () => {
    expect(isOnlineMeeting('Online')).toBeTrue();
    expect(isOnlineMeeting('online')).toBeTrue();
    expect(isOnlineMeeting('Offline')).toBeFalse();
    expect(isOnlineMeeting(null)).toBeFalse();
  });

  it('canJoinOnlineSession requires Online link and join window', () => {
    expect(
      canJoinOnlineSession('Online', 'https://meet.example/1', start, 30, startMs)
    ).toBeTrue();
    expect(canJoinOnlineSession('Online', '  ', start, 30, startMs)).toBeFalse();
    expect(
      canJoinOnlineSession('Offline', 'https://meet.example/1', start, 30, startMs)
    ).toBeFalse();
    expect(
      canJoinOnlineSession('Online', 'https://meet.example/1', start, 30, startMs - 1)
    ).toBeFalse();
  });
});
