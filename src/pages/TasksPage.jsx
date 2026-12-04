import {useState} from 'react';
import {Link} from 'react-router';
import {api} from '../api';
import TaskBoard from '../components/TaskBoard';
import TaskTable from '../components/TaskTable';
import ViewToggle from '../components/ViewToggle';
import {ErrorBox, Loading} from '../components/ui';
import {statusText} from '../format';
import {useSession} from '../session';
import {useLoad} from '../useLoad';
import {useView} from '../useView';
import {useWorkflows} from '../useWorkflows';
import {statusRank} from '../workflow';

// The statuses of the default workflow, used until the workflows are loaded.
const STATUSES = ['to_do', 'in_progress', 'in_review', 'done', 'blocked', 'cancelled'];

// Worker: "My tasks" (the backend already returns only tasks where he is assignee or reviewer).
// Manager/admin: "All tasks" with a "New task" button.
const TasksPage = () => {
  const {user} = useSession();
  const [view, setView] = useView();
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const {data: tasks, error, loading, reload} = useLoad(() => api.listTasks({status}), [status]);
  const workflows = useWorkflows();

  // Every status of every workflow, so a task in a custom status (like "qc") can be found too.
  const statuses = workflows
    ? [...new Set(workflows.flatMap((w) => w.statuses))].sort(
        (a, b) => statusRank(a) - statusRank(b),
      )
    : STATUSES;

  const isManager = user.role !== 'worker';
  const shown = (tasks || []).filter((t) => t.title.toLowerCase().includes(search.toLowerCase()));
  const emptyText = search
    ? 'No task matches your search.'
    : isManager
      ? 'No tasks yet.'
      : 'Nothing assigned to you yet.';

  return (
    <>
      <div className="page-head">
        <div>
          <div className="crumbs">Work</div>
          <h1>{isManager ? 'All tasks' : 'My tasks'}</h1>
        </div>
        {isManager && (
          <Link className="button primary" to="/tasks/new">
            + New task
          </Link>
        )}
      </div>

      <div className="filters">
        <input
          className="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search tasks"
          aria-label="Search tasks"
        />
        {view === 'list' && (
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            aria-label="Status filter"
          >
            <option value="">All statuses</option>
            {statuses.map((s) => (
              <option key={s} value={s}>
                {statusText(s)}
              </option>
            ))}
          </select>
        )}
        <span className="spacer" />
        <ViewToggle
          view={view}
          onChange={(next) => {
            setStatus(''); // the board shows every status as a column
            setView(next);
          }}
        />
      </div>

      <ErrorBox message={error} />
      {loading ? (
        <Loading />
      ) : (
        tasks &&
        (view === 'board' ? (
          <TaskBoard
            tasks={shown}
            user={user}
            workflows={workflows}
            onChange={reload}
            emptyText={emptyText}
          />
        ) : (
          <div className="card flush">
            <TaskTable tasks={shown} user={user} emptyText={emptyText} />
          </div>
        ))
      )}
    </>
  );
};

export default TasksPage;
