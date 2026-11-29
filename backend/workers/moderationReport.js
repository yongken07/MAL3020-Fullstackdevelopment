function referenceDetails(value, fallback) {
  if (!value) return { id: fallback, label: fallback };
  if (typeof value === 'object') {
    const id = String(value._id || value.id || fallback);
    return { id, label: value.name || value.studentId || id };
  }
  return { id: String(value), label: String(value) };
}

function countByReference(logs, field, fallback) {
  const counts = new Map();
  for (const log of logs) {
    const { id, label } = referenceDetails(log[field], fallback);
    const current = counts.get(id) || { id, label, count: 0 };
    current.count += 1;
    counts.set(id, current);
  }
  return [...counts.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

function calculateModerationStats(logs) {
  const actionsPerDay = new Map();
  for (const log of logs) {
    const date = new Date(log.createdAt).toISOString().slice(0, 10);
    actionsPerDay.set(date, (actionsPerDay.get(date) || 0) + 1);
  }
  return {
    actionsPerModerator: countByReference(logs, 'performedBy', 'Unknown moderator'),
    actionsPerRoom: countByReference(logs, 'room', 'No room'),
    actionsPerDay: [...actionsPerDay.entries()]
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => a.date.localeCompare(b.date))
  };
}

module.exports = { calculateModerationStats };