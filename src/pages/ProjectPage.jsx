import {useState} from 'react';
import {Link, useParams} from 'react-router';
import {api} from '../api';
import TaskTable from '../components/TaskTable';
import {ErrorBox, Field, Loading, StatusBadge} from '../components/ui';
import {formatDate} from '../format';
import {useSession} from '../session';
import {useLoad} from '../useLoad';

const ProjectPage = () => {
  const {id} = useParams();
  const {user} = useSession();
  const [panel, setPanel] = useState(null); // 'bulk' | 'split' | null
  const [actionError, setActionError] = useState(null);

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
        <Link to="/projects" className="back-link">
          ← Projects
        </Link>
        <ErrorBox message={error} />
      </>
    );

  const {project, tasks} = data;
  const total = tasks.length;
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
      <Link to="/projects" className="back-link">
        ← Projects
      </Link>
      <div className="page-head">
        <div>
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
          {Object.entries(project.progress).map(([status, count]) => (
            <span key={status}>
              <StatusBadge status={status} /> {count}
            </span>
          ))}
        </div>
      </section>

      <div className="toolbar">
        <Link className="button" to={`/tasks/new?project=${project.id}`}>
          + New task
        </Link>
        <button onClick={() => setPanel(panel === 'bulk' ? null : 'bulk')}>Add many tasks</button>
        <button onClick={() => setPanel(panel === 'split' ? null : 'split')} disabled={!unassigned}>
          Split {unassigned} unassigned by %
        </button>
        <span className="spacer" />
        <button className={isOpen ? 'danger-outline' : ''} onClick={toggleStatus}>
          {isOpen ? 'Close project' : 'Reopen project'}
        </button>
      </div>

      {panel === 'bulk' && <BulkForm projectId={project.id} onDone={finished} />}
      {panel === 'split' && (
        <SplitForm
          projectId={project.id}
          unassigned={unassigned}
          onSplit={reload}
          onDone={() => setPanel(null)}
        />
      )}

      <div className="card flush">
        <TaskTable tasks={tasks} user={user} emptyText="This project has no tasks yet." />
      </div>
    </>
  );
};

// POST /v1/tasks/bulk: one task per item, or batches of N items.
const BulkForm = ({projectId, onDone}) => {
  const [form, setForm] = useState({
    title: '',
    task_type: '',
    priority: 'medium',
    reviewer_id: '',
    item_type: '',
    item_ids: '',
    batch_size: '',
  });
  const [error, setError] = useState(null);
  const set = (key) => (event) => setForm({...form, [key]: event.target.value});

  const ids = form.item_ids
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
  const size = Number(form.batch_size);
  const taskCount = size > 0 ? Math.ceil(ids.length / size) : ids.length;

  const submit = async (event) => {
    event.preventDefault();
    setError(null);
    const task = {
      title: form.title.trim(),
      task_type: form.task_type.trim(),
      priority: form.priority,
      project_id: projectId,
    };
    if (form.reviewer_id.trim()) task.reviewer_id = form.reviewer_id.trim();

    const body = {task, items: ids.map((id) => ({type: form.item_type.trim(), id}))};
    if (size > 0) body.batch_size = size;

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
          <input value={form.reviewer_id} onChange={set('reviewer_id')} placeholder="faisal" />
        </Field>
      </div>
      <div className="row">
        <Field label="Item type *">
          <input value={form.item_type} onChange={set('item_type')} placeholder="poi" required />
        </Field>
        <Field label="Batch size (empty = one task per item)">
          <input type="number" min="1" value={form.batch_size} onChange={set('batch_size')} />
        </Field>
      </div>
      <Field label="Item ids * (one per line)">
        <textarea value={form.item_ids} onChange={set('item_ids')} rows={5} required />
      </Field>
      <div className="row-end">
        <span className="muted small">
          {ids.length} items → {taskCount} task{taskCount === 1 ? '' : 's'}
        </span>
        <button className="primary" type="submit" disabled={!ids.length}>
          Create tasks
        </button>
      </div>
    </form>
  );
};

// POST /v1/projects/:id/assign: split the unassigned tasks by percentage.
const SplitForm = ({projectId, unassigned, onSplit, onDone}) => {
  const [rows, setRows] = useState([
    {user_id: '', percent: 50},
    {user_id: '', percent: 50},
  ]);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  const total = rows.reduce((sum, row) => sum + (Number(row.percent) || 0), 0);
  const filled = rows.every((row) => row.user_id.trim() && Number(row.percent) > 0);

  const update = (index, key, value) =>
    setRows(rows.map((row, i) => (i === index ? {...row, [key]: value} : row)));

  const submit = async (event) => {
    event.preventDefault();
    setError(null);
    try {
      const answer = await api.splitProject(
        projectId,
        rows.map((row) => ({
          user_id: row.user_id.trim().toLowerCase(),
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
          {result.map((r) => (
            <li key={r.user_id}>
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
          <input
            value={row.user_id}
            onChange={(e) => update(i, 'user_id', e.target.value)}
            placeholder="user"
            aria-label="User"
          />
          <input
            type="number"
            min="1"
            max="100"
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
        <button className="primary" type="submit" disabled={total !== 100 || !filled}>
          Split
        </button>
      </div>
    </form>
  );
};

export default ProjectPage;
