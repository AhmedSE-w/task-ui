export const formatDate = (value) => {
  if (!value) return '-';
  // A date without a time ("2026-12-20") is read as local midnight,
  // so it is never shown as the day before in some time zones.
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00`) : new Date(value);
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export const formatDateTime = (value) =>
  new Date(value).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

export const statusText = (status) => (status || '').replaceAll('_', ' ');

// Turn one row of task_events into a sentence a person can read.
export const describeEvent = (event) => {
  const who = event.actor_id;
  const from = event.from_value;
  const to = event.to_value;

  switch (event.type) {
    case 'task.created':
      return `${who} created the task`;
    case 'task.assigned':
      return from
        ? `${who} reassigned the task from ${from} to ${to}`
        : `${who} assigned the task to ${to}`;
    case 'task.status_changed':
      return `${who} moved the task from ${statusText(from)} to ${statusText(to)}`;
    case 'task.comment_added':
      return `${who} added a comment`;
    case 'task.item_decided':
      return `${who} marked an item as ${to}`;
    default: {
      // task.title_changed, task.priority_changed, task.due_date_changed
      const field = event.type.replace('task.', '').replace('_changed', '').replace('_', ' ');
      return `${who} changed the ${field} from ${from ?? '-'} to ${to ?? '-'}`;
    }
  }
};
