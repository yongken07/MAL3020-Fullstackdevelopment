const { calculateModerationStats } = require('../workers/moderationReport');

describe('moderation report worker logic', () => {
  test('groups moderation actions by moderator, room, and day', () => {
    const report = calculateModerationStats([
      { performedBy: { _id: 'mod-1', name: 'Maya' }, room: { _id: 'room-1', name: 'Gaming' }, createdAt: '2026-11-28T12:00:00.000Z' },
      { performedBy: { _id: 'mod-1', name: 'Maya' }, room: { _id: 'room-1', name: 'Gaming' }, createdAt: '2026-11-28T13:00:00.000Z' },
      { performedBy: { _id: 'mod-2', name: 'Noah' }, room: { _id: 'room-2', name: 'Debate' }, createdAt: '2026-11-29T12:00:00.000Z' }
    ]);

    expect(report.actionsPerModerator).toEqual([
      { id: 'mod-1', label: 'Maya', count: 2 },
      { id: 'mod-2', label: 'Noah', count: 1 }
    ]);
    expect(report.actionsPerRoom).toEqual([
      { id: 'room-1', label: 'Gaming', count: 2 },
      { id: 'room-2', label: 'Debate', count: 1 }
    ]);
    expect(report.actionsPerDay).toEqual([
      { date: '2026-11-28', count: 2 },
      { date: '2026-11-29', count: 1 }
    ]);
  });
});