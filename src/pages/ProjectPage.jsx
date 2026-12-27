import {useState} from 'react';
import {Link, useParams} from 'react-router';
import {api} from '../api';
import ItemCards from '../components/ItemCards';
import TaskBoard from '../components/TaskBoard';
import TaskTable from '../components/TaskTable';
import UserSelect from '../components/UserSelect';
import ViewToggle from '../components/ViewToggle';
import WorkflowSelect from '../components/WorkflowSelect';
import {BackLink, ErrorBox, Field, Loading, StatusBadge} from '../components/ui';
import {formatDate} from '../format';
import {useSession} from '../session';
import {useLoad} from '../useLoad';
import {useUsers} from '../useUsers';
import {useView} from '../useView';
import {useWorkflows} from '../useWorkflows';
import {statusRank} from '../workflow';

const ProjectPage = () => {
  const {id} = useParams();
  const {user} = useSession();
  const [panel, setPanel] = useState(null); // 'bulk' | 'split' | null
  const [actionError, setActionError] = useState(null);
  const [view, setView] = useView();
  const workflows = useWorkflows();
  const isManager = user.role !== 'worker';

  const {data, error, loading, reload} = useLoad(async () => {
    const [project, tasks] = await Promise.all([
      api.getProject(id),
      api.listTasks({project_id: id}),
    ]);
    return {project, tasks};
  }, [id]);

  if (loading) return <Loading />;
  if (error)
    return (
      <>
        <BackLink fallback={isManager ? '/projects' : '/tasks'} />
        <ErrorBox message={error} />
      </>
    );

  const {project, tasks} = data;
  // Count from the backend's progress (all tasks of the project), not from `tasks`:
  // a worker only gets his own tasks in `tasks`, so "done of total" would be wrong for him.
  const total = Object.values(project.progress).reduce((sum, count) => sum + count, 0);
  const done = project.progress.done || 0;
  const unassigned = tasks.filter((t) => !t.assignee_id).length;
  const isOpen = project.status === 'open';

  const toggleStatus = async () => {
    setActionError(null);
    try {
      await api.updateProject(project.id, {status: isOpen ? 'closed' : 'open'});
      reload();
    } catch (err) {
      setActionError(err.message);
    }
  };

  const finished = () => {
    setPanel(null);
    reload();
  };

  return (
    <>
      <div className="page-head">
        <div>
          <div className="crumbs">
            {isManager ? <Link to="/projects">Projects</Link> : 'Project'} / {project.name}
          </div>
          <h1>{project.name}</h1>
          {project.description && <p className="muted">{project.description}</p>}
        </div>
        <span className={`badge project-${project.status}`}>{project.status}</span>
      </div>

      <ErrorBox message={actionError} />

      <section className="card">
        <div className="progress-head">
          <strong>
            {done} of {total} tasks done
          </strong>
          <span className="muted small">
            Owner {project.owner_id} · Due {formatDate(project.due_date)}
          </span>
        </div>
        <div className="progress-bar">
          <div style={{width: total ? `${(done / total) * 100}%` : 0}} />
        </div>
        <div className="progress-counts">
          {Object.entries(project.progress)
            .sort(([a], [b]) => statusRank(a) - statusRank(b))
            .map(([status, count]) => (
              <span key={status}>
                <StatusBadge status={status} /> {count}
              </span>
            ))}
        </div>
      </section>

      {/* Only managers change a project, so a worker does not see these buttons. */}
      {isManager && (
        <div className="toolbar">
          <Link className="button" to={`/tasks/new?project=${project.id}`}>
            + New task
          </Link>
          <button onClick={() => setPanel(panel === 'bulk' ? null : 'bulk')}>Add many tasks</button>
          <button
            onClick={() => setPanel(panel === 'split' ? null : 'split')}
            disabled={!unassigned}
          >
            Split {unassigned} unassigned by %
          </button>
          <span className="spacer" />
          <button className={isOpen ? 'danger-outline' : ''} onClick={toggleStatus}>
            {isOpen ? 'Close project' : 'Reopen project'}
          </button>
        </div>
      )}

      {panel === 'bulk' && (
        <BulkForm projectId={project.id} workflows={workflows} onDone={finished} />
      )}
      {panel === 'split' && (
        <SplitForm
          projectId={project.id}
          unassigned={unassigned}
          onSplit={reload}
          onDone={() => setPanel(null)}
        />
      )}

      <div className="filters">
        <h2 className="section-title">{isManager ? 'Tasks' : 'Your tasks in this project'}</h2>
        <span className="spacer" />
        <ViewToggle view={view} onChange={setView} />
      </div>

      {view === 'board' ? (
        <TaskBoard
          tasks={tasks}
          user={user}
          workflows={workflows}
          onChange={reload}
          emptyText="This project has no tasks yet."
        />
      ) : (
        <div className="card flush">
          <TaskTable tasks={tasks} user={user} emptyText="This project has no tasks yet." />
        </div>
      )}
    </>
  );
};

// POST /v1/tasks/bulk: one task per item, or batches of N items.
const BulkForm = ({projectId, workflows, onDone}) => {
  const [form, setForm] = useState({
    title: '',
    task_type: '',
    priority: 'medium',
    reviewer_id: '',
    workflow_id: '', // empty = the default workflow
    item_type: '',
    item_ids: [''],
    per_task: '1',
  });
  const users = useUsers();
  const [error, setError] = useState(null);
  const set = (key) => (event) => setForm({...form, [key]: event.target.value});

  const ids = form.item_ids.map((id) => id.trim()).filter(Boolean);
  const perTask = Math.max(1, Math.floor(Number(form.per_task)) || 1); // empty = 1
  const taskCount = Math.ceil(ids.length / perTask);

  const submit = async (event) => {
    event.preventDefault();
    setError(null);
    const task = {
      title: form.title.trim(),
      task_type: form.task_type.trim(),
      priority: form.priority,
      project_id: projectId,
    };
    if (form.reviewer_id) task.reviewer_id = form.reviewer_id;
    if (form.workflow_id) task.workflow_id = form.workflow_id;

    const body = {task, items: ids.map((id) => ({type: form.item_type.trim(), id}))};
    if (perTask > 1) body.batch_size = perTask;

    try {
      await api.createTasksBulk(body);
      onDone();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <form className="card form-card stack" onSubmit={submit}>
      <h2>Add many tasks</h2>
      <ErrorBox message={error} />
      <div className="row">
        <Field label="Title *">
          <input
            value={form.title}
            onChange={set('title')}
            placeholder="Verify pharmacy"
            required
          />
        </Field>
        <Field label="Task type *">
          <input
            value={form.task_type}
            onChange={set('task_type')}
            placeholder="verify_poi"
            required
          />
        </Field>
      </div>
      <div className="row">
        <Field label="Priority">
          <select value={form.priority} onChange={set('priority')}>
            {['low', 'medium', 'high', 'urgent'].map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </Field>
        <Field label="Reviewer">
          <UserSelect users={users} value={form.reviewer_id} onChange={set('reviewer_id')} />
        </Field>
      </div>
      <div className="row">
        <Field label="Item type *">
          <input value={form.item_type} onChange={set('item_type')} placeholder="poi" required />
        </Field>
        <Field label="Items in each task">
          <input type="number" min="1" value={form.per_task} onChange={set('per_task')} />
        </Field>
      </div>
      <WorkflowSelect
        workflows={workflows}
        value={form.workflow_id}
        onChange={set('workflow_id')}
      />
      <ItemCards
        ids={form.item_ids}
        onChange={(item_ids) => setForm({...form, item_ids})}
        perTask={perTask}
      />
      <div className="row-end">
        <span className="muted small">
          {ids.length} item{ids.length === 1 ? '' : 's'} → {taskCount} task
          {taskCount === 1 ? '' : 's'}
        </span>
        <button className="primary" type="submit" disabled={!ids.length}>
          Create tasks
        </button>
      </div>
    </form>
  );
};

// Why "Split" can't be pressed yet, so the user is not left guessing at a grey button.
// The backend takes whole numbers from 1 to 100 only, and they must add up to 100.
const splitProblem = (rows, total) => {
  if (rows.some((row) => !row.user_id)) return 'Choose a user in every row.';
  if (rows.some((row) => !Number.isInteger(Number(row.percent)) || Number(row.percent) < 1)) {
    return 'Use whole numbers from 1 to 100 (no decimals).';
  }
  if (total !== 100) return 'The total must be exactly 100%.';
  return null;
};

// POST /v1/projects/:id/assign: split the unassigned tasks by percentage.
const SplitForm = ({projectId, unassigned, onSplit, onDone}) => {
  const [rows, setRows] = useState([
    {user_id: '', percent: 50},
    {user_id: '', percent: 50},
  ]);
  const users = useUsers();
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  const total = rows.reduce((sum, row) => sum + (Number(row.percent) || 0), 0);
  const problem = splitProblem(rows, total);

  const update = (index, key, value) =>
    setRows(rows.map((row, i) => (i === index ? {...row, [key]: value} : row)));

  const submit = async (event) => {
    event.preventDefault();
    setError(null);
    try {
      const answer = await api.splitProject(
        projectId,
        rows.map((row) => ({
          user_id: row.user_id,
          percent: Number(row.percent),
        })),
      );
      setResult(answer);
      onSplit(); // refresh the task table behind the result right away
    } catch (err) {
      setError(err.message);
    }
  };

  if (result) {
    return (
      <div className="card form-card stack">
        <h2>Done</h2>
        <ul>
          {result.map((r, i) => (
            <li key={i}>
              {r.user_id} got {r.count} task{r.count === 1 ? '' : 's'}
            </li>
          ))}
        </ul>
        <div className="row-end">
          <button className="primary" onClick={onDone}>
            OK
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className="card form-card stack" onSubmit={submit}>
      <h2>Split {unassigned} unassigned tasks</h2>
      <ErrorBox message={error} />
      {rows.map((row, i) => (
        <div className="row split-row" key={i}>
          <UserSelect
            users={users}
            value={row.user_id}
            onChange={(e) => update(i, 'user_id', e.target.value)}
            empty="Choose a user"
            hidden={rows.filter((_, j) => j !== i).map((other) => other.user_id)}
            aria-label="User"
          />
          <input
            type="number"
            min="1"
            max="100"
            step="1"
            value={row.percent}
            onChange={(e) => update(i, 'percent', e.target.value)}
            aria-label="Percent"
          />
          <span>%</span>
          <button
            type="button"
            onClick={() => setRows(rows.filter((_, j) => j !== i))}
            disabled={rows.length === 1}
            aria-label="Remove row"
          >
            ✕
          </button>
        </div>
      ))}
      <div className="row-end">
        <button type="button" onClick={() => setRows([...rows, {user_id: '', percent: 0}])}>
          + Add person
        </button>
        <span className={total === 100 ? 'ok-text' : 'warn-text'}>Total: {total}%</span>
        <button className="primary" type="submit" disabled={Boolean(problem)}>
          Split
        </button>
      </div>
      {problem && <p className="muted small split-hint">{problem}</p>}
    </form>
  );
};

export default ProjectPage;
