import {useState} from 'react';
import {Link} from 'react-router';
import {api} from '../api';
import {formatDate, statusText} from '../format';
import {MAIN_STATUSES, movesFor, reasonQuestion, workflowOf} from '../workflow';
import Avatar from './Avatar';
import {Empty, ErrorBox, Modal, PriorityBadge} from './ui';

// A Jira-like board: one column per status, one card per task.
// Drag a card to another column to move the task. While dragging, only the columns
// the user is allowed to move to light up (same rules as the buttons in Task details).
// `workflows` is the list from GET /v1/workflows: each card follows the moves of its own workflow.
const TaskBoard = ({tasks, user, workflows, onChange, emptyText = 'No tasks yet.'}) => {
  const [dragged, setDragged] = useState(null);
  const [over, setOver] = useState(null);
  const [error, setError] = useState(null);
  const [needsReason, setNeedsReason] = useState(null); // {task, move}
  const [reason, setReason] = useState('');

  if (!tasks.length) return <Empty>{emptyText}</Empty>;

  const allowedMoves = dragged ? movesFor(dragged, user, workflowOf(dragged, workflows)) : [];
  const canDropOn = (status) => allowedMoves.some((move) => move.to === status);

  // Any other status (blocked, cancelled, or one from a custom workflow such as "qc")
  // gets a column when a task is in it, or while a card that may go there is being dragged.
  // Without this, a task in such a status would not show on the board at all.
  const extra = [
    ...new Set([...tasks.map((t) => t.status), ...allowedMoves.map((m) => m.to)]),
  ].filter((s) => !MAIN_STATUSES.includes(s));
  const columns = [...MAIN_STATUSES, ...extra];

  const move = async (task, to, extraFields = {}) => {
    setError(null);
    try {
      await api.moveTask(task.id, {to, ...extraFields});
    } catch (err) {
      setError(`${task.title}: ${err.message}`);
    }
    onChange(); // reload the board, also after an error (someone may have moved the task)
  };

  const drop = (status) => {
    const task = dragged;
    setDragged(null);
    setOver(null);
    const chosen = allowedMoves.find((m) => m.to === status);
    if (!task || !chosen) return;

    if (chosen.required?.includes('reason')) {
      setReason('');
      setNeedsReason({task, move: chosen});
      return;
    }
    move(task, status);
  };

  const confirmReason = async (event) => {
    event.preventDefault();
    await move(needsReason.task, needsReason.move.to, {reason});
    // Close the popup even if it failed, so the error message above the board can be seen.
    setNeedsReason(null);
  };

  return (
    <>
      <ErrorBox message={error} />
      <div className="board">
        {columns.map((status) => {
          const list = tasks.filter((t) => t.status === status);
          const allowed = dragged && canDropOn(status);
          return (
            <section
              key={status}
              className={[
                'column',
                dragged && !allowed && dragged.status !== status ? 'dimmed' : '',
                allowed ? 'droppable' : '',
                allowed && over === status ? 'over' : '',
              ].join(' ')}
              onDragOver={(e) => {
                if (!allowed) return;
                e.preventDefault(); // this is what tells the browser "you may drop here"
                setOver(status);
              }}
              onDragLeave={() => setOver(null)}
              onDrop={(e) => {
                e.preventDefault();
                drop(status);
              }}
            >
              <header className="column-head">
                <span className={`dot status-${status}`} />
                <span>{statusText(status)}</span>
                <span className="count">{list.length}</span>
              </header>
              <div className="column-body">
                {list.map((task) => (
                  <Link
                    key={task.id}
                    to={`/tasks/${task.id}`}
                    className={`task-card ${dragged?.id === task.id ? 'dragging' : ''}`}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.effectAllowed = 'move';
                      setError(null); // a new move: the last error is not about it
                      setDragged(task);
                    }}
                    onDragEnd={() => {
                      setDragged(null);
                      setOver(null);
                    }}
                  >
                    <div className="task-card-title">{task.title}</div>
                    <div className="task-card-sub">
                      {task.task_type}
                      {task.target_kind === 'batch'
                        ? ' · batch'
                        : task.item_id
                          ? ` · ${task.item_type} #${task.item_id}`
                          : ''}
                    </div>
                    <div className="task-card-foot">
                      <PriorityBadge priority={task.priority} />
                      {task.due_date && (
                        <span className="muted small">{formatDate(task.due_date)}</span>
                      )}
                      <span className="spacer" />
                      {task.reviewer_id && (
                        <span className="reviewer-mark" title={`Reviewer: ${task.reviewer_id}`}>
                          <Avatar name={task.reviewer_id} size={20} />
                        </span>
                      )}
                      <Avatar name={task.assignee_id} size={24} />
                    </div>
                  </Link>
                ))}
                {!list.length && <div className="column-empty">No tasks</div>}
              </div>
            </section>
          );
        })}
      </div>
      {/* Dragging does not work with a finger, so touch screens get another hint (index.css). */}
      <p className="muted small">
        <span className="mouse-only">
          Drag a card to move it. Only the columns you are allowed to move to light up.
        </span>
        <span className="touch-only">To move a task, open it and use its buttons.</span>
      </p>

      {needsReason && (
        <Modal title={reasonQuestion(needsReason.move)} onClose={() => setNeedsReason(null)}>
          <form onSubmit={confirmReason} className="stack">
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Write the reason (the assignee will see it as a comment)"
              rows={3}
              autoFocus
            />
            <div className="row-end">
              <button type="button" onClick={() => setNeedsReason(null)}>
                Cancel
              </button>
              <button className="primary" type="submit" disabled={!reason.trim()}>
                Confirm
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
};

export default TaskBoard;
