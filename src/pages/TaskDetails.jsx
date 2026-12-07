import {useState} from 'react';
import {Link, useParams} from 'react-router';
import {api} from '../api';
import Avatar from '../components/Avatar';
import {
  BackLink,
  ErrorBox,
  Field,
  Loading,
  Modal,
  PriorityBadge,
  StatusBadge,
} from '../components/ui';
import {describeEvent, formatDate, formatDateTime} from '../format';
import {useSession} from '../session';
import {useLoad} from '../useLoad';
import {USER_ID_HINT, USER_ID_PATTERN, toUserId} from '../users';
import {canDecideItems, movesFor, reasonQuestion, workflowOf} from '../workflow';

// One shared screen for everyone. Which buttons appear depends on the task's status + the user's role.
const TaskDetails = () => {
  const {id} = useParams();
  const {user} = useSession();
  const [actionError, setActionError] = useState(null);

  const {data, error, loading, reload} = useLoad(async () => {
    const [task, comments, events, workflows] = await Promise.all([
      api.getTask(id),
      api.listComments(id),
      api.listEvents(id),
      // Without the workflows the buttons fall back to the default workflow, so don't fail.
      api.listWorkflows().catch(() => null),
    ]);
    const project = task.project_id
      ? await api.getProject(task.project_id).catch(() => null)
      : null;
    return {task, comments, events, project, workflow: workflowOf(task, workflows)};
  }, [id]);

  // Every button goes through here: run the request, show the backend's error if any,
  // then refresh. Refresh after an error too: maybe someone else changed the task meanwhile,
  // and the screen should show how it is now.
  const run = async (action) => {
    setActionError(null);
    try {
      await action();
      return true;
    } catch (err) {
      setActionError(err.message);
      return false;
    } finally {
      reload();
    }
  };

  if (loading) return <Loading />;
  if (error)
    return (
      <>
        <BackLink fallback="/tasks" />
        <ErrorBox message={error} />
      </>
    );

  const {task, comments, events, project, workflow} = data;
  const isManager = user.role !== 'worker';

  return (
    <>
      <BackLink fallback="/tasks" />
      <div className="page-head">
        <h1>{task.title}</h1>
        <StatusBadge status={task.status} />
      </div>

      <ErrorBox message={actionError} />

      <div className="details-grid">
        <div className="stack">
          <section className="card">
            <dl className="info">
              <Info label="Project">
                {project ? <Link to={`/projects/${project.id}`}>{project.name}</Link> : '-'}
              </Info>
              <Info label="Type">{task.task_type}</Info>
              <Info label="Assignee">
                <Person name={task.assignee_id} empty="unassigned" />
              </Info>
              <Info label="Reviewer">
                <Person name={task.reviewer_id} empty="-" />
              </Info>
              <Info label="Priority">
                <PriorityBadge priority={task.priority} />
              </Info>
              <Info label="Due">{formatDate(task.due_date)}</Info>
              <Info label="Workflow">{workflow ? workflow.name : '-'}</Info>
              {task.target_kind === 'item' && (
                <Info label="Item">
                  {task.item_type} #{task.item_id}
                </Info>
              )}
            </dl>
            <MoveButtons task={task} user={user} workflow={workflow} run={run} />
          </section>

          {task.target_kind === 'batch' && <ItemsTable task={task} user={user} run={run} />}

          <Comments comments={comments} run={run} taskId={task.id} />
        </div>

        <div className="stack">
          {isManager && <ManagerPanel key={task.updatedAt} task={task} run={run} />}
          <History events={events} />
        </div>
      </div>
    </>
  );
};

const Person = ({name, empty}) =>
  name ? (
    <span className="person">
      <Avatar name={name} size={24} />
      {name}
    </span>
  ) : (
    <span className="muted">{empty}</span>
  );

const Info = ({label, children}) => (
  <div>
    <dt>{label}</dt>
    <dd>{children}</dd>
  </div>
);

const MoveButtons = ({task, user, workflow, run}) => {
  const [sendBack, setSendBack] = useState(null); // the move that needs a reason
  const [reason, setReason] = useState('');
  const moves = movesFor(task, user, workflow);

  const pending = (task.items || []).filter((item) => item.decision === 'pending').length;
  const blockedByItems = (move) =>
    task.target_kind === 'batch' && move.to === 'done' && pending > 0;

  const click = (move) => {
    if (move.required?.includes('reason')) {
      setReason('');
      setSendBack(move);
      return;
    }
    run(() => api.moveTask(task.id, {to: move.to}));
  };

  const confirm = async (event) => {
    event.preventDefault();
    await run(() => api.moveTask(task.id, {to: sendBack.to, reason}));
    // Close the popup even if it failed, so the error message on the page can be seen.
    setSendBack(null);
  };

  if (!moves.length) {
    return <p className="muted small">No moves for you at this status.</p>;
  }

  return (
    <div className="move-bar">
      {moves.map((move) => (
        <button
          key={move.to}
          className={
            move.to === 'cancelled' || move.to === 'blocked'
              ? 'danger-outline'
              : move.required
                ? '' // "Send back" is a second choice, so it is not the mint main button
                : 'primary'
          }
          disabled={blockedByItems(move)}
          onClick={() => click(move)}
        >
          {move.label}
        </button>
      ))}
      {moves.some(blockedByItems) && (
        <span className="muted small">
          {pending === 1 ? '1 item still needs' : `${pending} items still need`} a decision before
          approving.
        </span>
      )}

      {sendBack && (
        <Modal title={reasonQuestion(sendBack)} onClose={() => setSendBack(null)}>
          <form onSubmit={confirm} className="stack">
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Write the reason (the assignee will see it as a comment)"
              rows={3}
              autoFocus
            />
            <div className="row-end">
              <button type="button" onClick={() => setSendBack(null)}>
                Cancel
              </button>
              <button className="primary" type="submit" disabled={!reason.trim()}>
                Confirm
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

const ItemsTable = ({task, user, run}) => {
  const [rejecting, setRejecting] = useState(null); // item id whose reason box is open
  const [reason, setReason] = useState('');
  const canDecide = canDecideItems(task, user);

  const decide = (item, decision, why) =>
    run(() => api.decideItem(task.id, item.id, why ? {decision, reason: why} : {decision}));

  const confirmReject = async (event, item) => {
    event.preventDefault();
    const ok = await decide(item, 'rejected', reason);
    if (ok) {
      setRejecting(null);
      setReason('');
    }
  };

  return (
    <section className="card">
      <h2>Items</h2>
      {!canDecide && ['to_do', 'in_progress', 'in_review'].includes(task.status) && (
        <p className="muted small">
          {task.status === 'in_review'
            ? 'Only the reviewer or a manager decides items.'
            : 'Items are decided by the reviewer while the task is in review.'}
        </p>
      )}
      <table className="table stack-table">
        <thead>
          <tr>
            <th>Item</th>
            <th>Decision</th>
            <th>Reason</th>
            {canDecide && <th />}
          </tr>
        </thead>
        <tbody>
          {task.items.map((item) => (
            <tr key={item.id}>
              <td>
                {item.item_type} #{item.item_id}
              </td>
              <td>
                <span className={`badge decision-${item.decision}`}>{item.decision}</span>
              </td>
              <td data-label="Reason:" className={item.reason ? undefined : 'hide-on-phone'}>
                {item.reason || <span className="muted">-</span>}
              </td>
              {canDecide && (
                <td className="item-actions">
                  {rejecting === item.id ? (
                    <form className="inline-form" onSubmit={(e) => confirmReject(e, item)}>
                      <input
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="Reason"
                        autoFocus
                      />
                      <button className="danger" type="submit" disabled={!reason.trim()}>
                        Reject
                      </button>
                      <button type="button" onClick={() => setRejecting(null)}>
                        ✕
                      </button>
                    </form>
                  ) : (
                    <>
                      <button
                        className="success"
                        disabled={item.decision === 'approved'}
                        onClick={() => decide(item, 'approved')}
                      >
                        Approve
                      </button>
                      <button
                        className="danger-outline"
                        disabled={item.decision === 'rejected'}
                        onClick={() => {
                          setReason('');
                          setRejecting(item.id);
                        }}
                      >
                        Reject
                      </button>
                    </>
                  )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
};

const Comments = ({comments, run, taskId}) => {
  const [text, setText] = useState('');

  const send = async (event) => {
    event.preventDefault();
    const ok = await run(() => api.addComment(taskId, text.trim()));
    if (ok) setText('');
  };

  return (
    <section className="card">
      <h2>Comments</h2>
      {comments.length === 0 && <p className="muted small">No comments yet.</p>}
      <ul className="comments">
        {comments.map((comment) => (
          <li key={comment.id}>
            <Avatar name={comment.author_id} size={30} />
            <div className="comment-bubble">
              <div className="comment-head">
                <strong>{comment.author_id}</strong>
                <span className="muted small">{formatDateTime(comment.createdAt)}</span>
              </div>
              <p>{comment.body}</p>
            </div>
          </li>
        ))}
      </ul>
      <form className="inline-form" onSubmit={send}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Write a comment…"
        />
        <button className="primary" type="submit" disabled={!text.trim()}>
          Send
        </button>
      </form>
    </section>
  );
};

const History = ({events}) => (
  <section className="card">
    <h2>History</h2>
    <ol className="timeline">
      {events.map((event) => (
        <li key={event.id}>
          <span className="muted small">{formatDateTime(event.createdAt)}</span>
          <span>{describeEvent(event)}</span>
        </li>
      ))}
    </ol>
  </section>
);

const ManagerPanel = ({task, run}) => {
  const [form, setForm] = useState({
    title: task.title,
    priority: task.priority,
    due_date: task.due_date || '',
  });
  const [assignee, setAssignee] = useState('');
  // Assigning the task to the person who already has it would only add a useless event.
  const newAssignee = toUserId(assignee);
  const canAssign = newAssignee !== '' && newAssignee !== task.assignee_id;

  // Only the fields the manager really changed are sent (each one becomes an event).
  const changes = {};
  if (form.title.trim() && form.title.trim() !== task.title) changes.title = form.title.trim();
  if (form.priority !== task.priority) changes.priority = form.priority;
  if (form.due_date && form.due_date !== task.due_date) changes.due_date = form.due_date;
  const changed = Object.keys(changes).length > 0;

  const save = (event) => {
    event.preventDefault();
    if (changed) run(() => api.updateTask(task.id, changes));
  };

  const assign = async (event) => {
    event.preventDefault();
    const ok = await run(() => api.assignTask(task.id, newAssignee));
    if (ok) setAssignee('');
  };

  return (
    <section className="card">
      <h2>Manage</h2>
      <form className="stack" onSubmit={save}>
        <Field label="Title">
          <input value={form.title} onChange={(e) => setForm({...form, title: e.target.value})} />
        </Field>
        <div className="row">
          <Field label="Priority">
            <select
              value={form.priority}
              onChange={(e) => setForm({...form, priority: e.target.value})}
            >
              {['low', 'medium', 'high', 'urgent'].map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </Field>
          <Field label="Due date">
            <input
              type="date"
              value={form.due_date}
              onChange={(e) => setForm({...form, due_date: e.target.value})}
            />
          </Field>
        </div>
        <button type="submit" disabled={!changed}>
          Save changes
        </button>
      </form>

      <hr />

      <form className="inline-form" onSubmit={assign}>
        <input
          value={assignee}
          onChange={(e) => setAssignee(e.target.value)}
          placeholder={task.assignee_id ? `Reassign (now ${task.assignee_id})` : 'Assign to…'}
          pattern={USER_ID_PATTERN}
          title={USER_ID_HINT}
        />
        <button type="submit" disabled={!canAssign}>
          Assign
        </button>
      </form>
    </section>
  );
};

export default TaskDetails;
