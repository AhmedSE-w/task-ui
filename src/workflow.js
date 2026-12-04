import {statusText} from './format';

// Which buttons a task gets comes from the task's OWN workflow (GET /v1/workflows).
// The UI uses the workflow only to decide which buttons to show.
// The backend still checks every move, so a wrong button can never break the rules.

const OPEN = ['to_do', 'in_progress', 'in_review'];

// The main path of a task, in order. The board's columns and the project's counts follow it.
export const MAIN_STATUSES = [...OPEN, 'done'];

// For sorting: the main statuses in their order, any other status (blocked, qc...) after them.
export const statusRank = (status) => {
  const index = MAIN_STATUSES.indexOf(status);
  return index === -1 ? MAIN_STATUSES.length : index;
};

// The moves of the DEFAULT workflow, copied from the backend
// (task-service/src/services/default-workflow.js).
// Only used when the workflows could not be loaded.
const DEFAULT_MOVES = [
  {from: 'to_do', to: 'in_progress', by: ['assignee']},
  {from: 'in_progress', to: 'in_review', by: ['assignee']},
  {from: 'in_review', to: 'done', by: ['reviewer', 'manager', 'admin']},
  {
    from: 'in_review',
    to: 'in_progress',
    by: ['reviewer', 'manager', 'admin'],
    required: ['reason'],
  },
  ...OPEN.map((from) => ({from, to: 'blocked', by: ['manager', 'admin']})),
  ...OPEN.map((from) => ({from, to: 'cancelled', by: ['manager', 'admin']})),
];

// The words on the buttons. The default workflow's moves have their own words,
// any other move (from a custom workflow) says where it goes: "Move to qc".
const LABELS = {
  'to_do>in_progress': 'Start work',
  'in_progress>in_review': 'Submit for review',
  'in_review>done': 'Approve',
  'in_review>in_progress': 'Send back',
};
const END_LABELS = {blocked: 'Block', cancelled: 'Cancel task'};

const labelOf = (move) =>
  LABELS[`${move.from}>${move.to}`] || END_LABELS[move.to] || `Move to ${statusText(move.to)}`;

// The workflow of one task, out of the list from GET /v1/workflows.
export const workflowOf = (task, workflows) =>
  (workflows || []).find((workflow) => workflow.id === task.workflow_id);

// Same checks as transitionTask in task.service.js, so the user only sees moves that will work.
export const movesFor = (task, user, workflow) => {
  const fromHere = (workflow?.transitions || DEFAULT_MOVES).filter(
    (move) => move.from === task.status,
  );
  // The backend only looks at the FIRST move to each status (transitions.find), so the UI too.
  const first = fromHere.filter(
    (move, index) => fromHere.findIndex((other) => other.to === move.to) === index,
  );

  return first
    .filter((move) => {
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
    })
    .map((move) => ({...move, label: labelOf(move)}));
};

// The question in the popup of a move that needs a reason ("Why send back?").
export const reasonQuestion = (move) => `Why ${move.label.toLowerCase()}?`;

export const canDecideItems = (task, user) =>
  task.target_kind === 'batch' &&
  task.status === 'in_review' &&
  user.name !== task.assignee_id &&
  (user.role !== 'worker' || user.name === task.reviewer_id);
