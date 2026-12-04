// The moves of the DEFAULT workflow, copied from the backend
// (task-service/src/services/default-workflow.js).
// The UI uses them only to decide which buttons to show.
// The backend still checks every move, so a wrong button can never break the rules.

const OPEN = ['to_do', 'in_progress', 'in_review'];

// The main path of a task, in order. The board's columns and the project's counts follow it.
export const MAIN_STATUSES = [...OPEN, 'done'];

// For sorting: the main statuses in their order, any other status (blocked, qc...) after them.
export const statusRank = (status) => {
  const index = MAIN_STATUSES.indexOf(status);
  return index === -1 ? MAIN_STATUSES.length : index;
};

export const DEFAULT_MOVES = [
  {from: 'to_do', to: 'in_progress', by: ['assignee'], label: 'Start work'},
  {from: 'in_progress', to: 'in_review', by: ['assignee'], label: 'Submit for review'},
  {from: 'in_review', to: 'done', by: ['reviewer', 'manager', 'admin'], label: 'Approve'},
  {
    from: 'in_review',
    to: 'in_progress',
    by: ['reviewer', 'manager', 'admin'],
    required: ['reason'],
    label: 'Send back',
  },
  ...OPEN.map((from) => ({from, to: 'blocked', by: ['manager', 'admin'], label: 'Block'})),
  ...OPEN.map((from) => ({from, to: 'cancelled', by: ['manager', 'admin'], label: 'Cancel task'})),
];

// Same checks as transitionTask in task.service.js, so the user only sees moves that will work.
export const movesFor = (task, user) =>
  DEFAULT_MOVES.filter((move) => {
    if (move.from !== task.status) return false;

    const allowed = move.by.some(
      (who) =>
        who === user.role ||
        (who === 'assignee' && user.name === task.assignee_id) ||
        (who === 'reviewer' && user.name === task.reviewer_id),
    );
    if (!allowed) return false;

    // Nobody reviews their own task, not even a manager.
    if (move.by.includes('reviewer') && user.name === task.assignee_id) return false;
    return true;
  });

export const canDecideItems = (task, user) =>
  task.target_kind === 'batch' &&
  task.status === 'in_review' &&
  user.name !== task.assignee_id &&
  (user.role !== 'worker' || user.name === task.reviewer_id);
