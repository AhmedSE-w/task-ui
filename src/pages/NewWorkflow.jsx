import {useState} from 'react';
import {api} from '../api';
import {ErrorBox, Field} from '../components/ui';

const WHO = ['assignee', 'reviewer', 'worker', 'manager', 'admin'];

// Admin only: build a workflow = a list of statuses + which moves between them are allowed, and by whom.
const NewWorkflow = () => {
  const [name, setName] = useState('');
  const [statuses, setStatuses] = useState(['to_do', 'in_progress', 'done']);
  const [newStatus, setNewStatus] = useState('');
  const [moves, setMoves] = useState([
    {from: 'to_do', to: 'in_progress', by: ['assignee'], reason: false},
    {from: 'in_progress', to: 'done', by: ['assignee'], reason: false},
  ]);
  const [error, setError] = useState(null);
  const [created, setCreated] = useState(null);

  const addStatus = (event) => {
    event.preventDefault();
    const status = newStatus.trim().toLowerCase().replaceAll(' ', '_');
    if (status && !statuses.includes(status)) setStatuses([...statuses, status]);
    setNewStatus('');
  };

  // Removing a status also removes the moves that use it, so no move points to a missing status.
  const removeStatus = (status) => {
    setStatuses(statuses.filter((s) => s !== status));
    setMoves(moves.filter((m) => m.from !== status && m.to !== status));
  };

  const updateMove = (index, changes) =>
    setMoves(moves.map((move, i) => (i === index ? {...move, ...changes} : move)));

  const toggleWho = (index, who) => {
    const by = moves[index].by;
    updateMove(index, {by: by.includes(who) ? by.filter((w) => w !== who) : [...by, who]});
  };

  const valid =
    name.trim() &&
    statuses.length >= 2 &&
    moves.length > 0 &&
    moves.every((m) => m.from && m.to && m.from !== m.to && m.by.length > 0);

  const submit = async (event) => {
    event.preventDefault();
    setError(null);
    const body = {
      name: name.trim(),
      statuses,
      transitions: moves.map(({from, to, by, reason}) =>
        reason ? {from, to, by, required: ['reason']} : {from, to, by},
      ),
    };
    try {
      setCreated(await api.createWorkflow(body));
    } catch (err) {
      setError(err.message);
    }
  };

  if (created) {
    return (
      <div className="card form-card stack">
        <h1>Workflow created</h1>
        <p>
          <strong>{created.name}</strong> with {created.statuses.length} statuses and{' '}
          {created.transitions.length} moves.
        </p>
        <p>
          Managers can now pick it under <strong>Workflow</strong> in “New task” and “Add many
          tasks”. Each task then shows the buttons of its own workflow.
        </p>
        <p className="muted small">
          Workflow id: <code>{created.id}</code>
        </p>
        <div className="row-end">
          <button className="primary" onClick={() => setCreated(null)}>
            Create another
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <h1>New workflow</h1>
      <form className="card form-card stack" onSubmit={submit}>
        <ErrorBox message={error} />
        <Field label="Name *">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Review only" />
        </Field>

        <fieldset>
          <legend>Statuses (first one = where new tasks start)</legend>
          <div className="chips">
            {statuses.map((status) => (
              <span className="chip static" key={status}>
                {status}
                <button
                  type="button"
                  onClick={() => removeStatus(status)}
                  aria-label={`Remove ${status}`}
                >
                  ✕
                </button>
              </span>
            ))}
          </div>
          <div className="inline-form">
            <input
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addStatus(e)}
              placeholder="New status, e.g. qc"
            />
            <button type="button" onClick={addStatus} disabled={!newStatus.trim()}>
              Add status
            </button>
          </div>
        </fieldset>

        <fieldset>
          <legend>Moves</legend>
          {/* On a narrow screen the table scrolls sideways inside this box, not the whole page. */}
          <div className="table-scroll">
            <table className="table moves-table">
              <thead>
                <tr>
                  <th>From</th>
                  <th>To</th>
                  <th>Who can do it</th>
                  <th>Needs reason</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {moves.map((move, i) => (
                  <tr key={i}>
                    <td>
                      <select
                        value={move.from}
                        onChange={(e) => updateMove(i, {from: e.target.value})}
                      >
                        <option value="">-</option>
                        {statuses.map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <select value={move.to} onChange={(e) => updateMove(i, {to: e.target.value})}>
                        <option value="">-</option>
                        {statuses.map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <div className="who">
                        {WHO.map((who) => (
                          <label key={who}>
                            <input
                              type="checkbox"
                              checked={move.by.includes(who)}
                              onChange={() => toggleWho(i, who)}
                            />
                            {who}
                          </label>
                        ))}
                      </div>
                    </td>
                    <td>
                      <input
                        type="checkbox"
                        checked={move.reason}
                        onChange={(e) => updateMove(i, {reason: e.target.checked})}
                        aria-label="Needs reason"
                      />
                    </td>
                    <td>
                      <button
                        type="button"
                        onClick={() => setMoves(moves.filter((_, j) => j !== i))}
                        aria-label="Remove move"
                      >
                        ✕
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button
            type="button"
            onClick={() => setMoves([...moves, {from: '', to: '', by: [], reason: false}])}
          >
            + Add move
          </button>
        </fieldset>

        <div className="row-end">
          <button className="primary" type="submit" disabled={!valid}>
            Create workflow
          </button>
        </div>
      </form>
    </>
  );
};

export default NewWorkflow;
