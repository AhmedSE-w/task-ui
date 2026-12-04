import {useState} from 'react';
import {useNavigate, useSearchParams} from 'react-router';
import {api} from '../api';
import WorkflowSelect from '../components/WorkflowSelect';
import {BackLink, ErrorBox, Field} from '../components/ui';
import {useLoad} from '../useLoad';
import {USER_ID_HINT, USER_ID_PATTERN, toUserId} from '../users';
import {useWorkflows} from '../useWorkflows';

// One task on one item, or one batch task on many items (one id per line).
const NewTask = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const {data: projects} = useLoad(() => api.listProjects());
  const workflows = useWorkflows();
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: '',
    task_type: '',
    priority: 'medium',
    assignee_id: '',
    reviewer_id: '',
    due_date: '',
    project_id: params.get('project') || '',
    workflow_id: '', // empty = the default workflow
    item_type: '',
    item_ids: '',
  });

  const set = (key) => (event) => setForm({...form, [key]: event.target.value});
  const ids = form.item_ids
    .split('\n')
    .map((id) => id.trim())
    .filter(Boolean);

  const submit = async (event) => {
    event.preventDefault();
    setError(null);
    setSaving(true);

    const body = {
      title: form.title.trim(),
      task_type: form.task_type.trim(),
      priority: form.priority,
      target: {
        kind: ids.length > 1 ? 'batch' : 'item',
        items: ids.map((id) => ({type: form.item_type.trim(), id})),
      },
    };
    // Optional fields are only sent when filled, otherwise the validator refuses "" for a uuid/date.
    for (const key of ['due_date', 'project_id', 'workflow_id']) {
      if (form[key].trim()) body[key] = form[key].trim();
    }
    for (const key of ['assignee_id', 'reviewer_id']) {
      if (form[key].trim()) body[key] = toUserId(form[key]);
    }

    try {
      const task = await api.createTask(body);
      navigate(`/tasks/${task.id}`, {replace: true});
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <>
      <BackLink fallback="/tasks" />
      <h1>New task</h1>
      <form className="card form-card stack" onSubmit={submit}>
        <ErrorBox message={error} />
        <Field label="Title *">
          <input
            value={form.title}
            onChange={set('title')}
            placeholder="Verify Nahdi Olaya branch"
            required
          />
        </Field>
        <div className="row">
          <Field label="Task type *">
            <input
              value={form.task_type}
              onChange={set('task_type')}
              placeholder="verify_poi"
              required
            />
          </Field>
          <Field label="Priority">
            <select value={form.priority} onChange={set('priority')}>
              {['low', 'medium', 'high', 'urgent'].map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </Field>
        </div>
        <div className="row">
          <Field label="Assignee">
            <input
              value={form.assignee_id}
              onChange={set('assignee_id')}
              placeholder="ahmed"
              pattern={USER_ID_PATTERN}
              title={USER_ID_HINT}
            />
          </Field>
          <Field label="Reviewer">
            <input
              value={form.reviewer_id}
              onChange={set('reviewer_id')}
              placeholder="faisal"
              pattern={USER_ID_PATTERN}
              title={USER_ID_HINT}
            />
          </Field>
        </div>
        <div className="row">
          <Field label="Project">
            <select value={form.project_id} onChange={set('project_id')}>
              <option value="">No project</option>
              {(projects || []).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.status === 'closed' ? `${p.name} (closed)` : p.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Due date">
            <input type="date" value={form.due_date} onChange={set('due_date')} />
          </Field>
        </div>
        <WorkflowSelect
          workflows={workflows}
          value={form.workflow_id}
          onChange={set('workflow_id')}
        />

        <fieldset>
          <legend>What is the task about?</legend>
          <div className="row">
            <Field label="Item type *">
              <input
                value={form.item_type}
                onChange={set('item_type')}
                placeholder="poi"
                required
              />
            </Field>
            <Field label="Item ids * (one per line)">
              <textarea
                value={form.item_ids}
                onChange={set('item_ids')}
                rows={3}
                placeholder="12345"
                required
              />
            </Field>
          </div>
          <p className="muted small">
            {ids.length > 1
              ? `${ids.length} items → one batch task; the reviewer decides each item.`
              : 'One id → a task on one item. More than one → a batch task.'}
          </p>
        </fieldset>

        <div className="row-end">
          <button className="primary" type="submit" disabled={saving || !ids.length}>
            {saving ? 'Creating…' : 'Create task'}
          </button>
        </div>
      </form>
    </>
  );
};

export default NewTask;
