import {useState} from 'react';
import {Link} from 'react-router';
import {api} from '../api';
import TaskTable from '../components/TaskTable';
import {ErrorBox, Loading} from '../components/ui';
import {useSession} from '../session';
import {useLoad} from '../useLoad';

const STATUSES = ['to_do', 'in_progress', 'in_review', 'done', 'blocked', 'cancelled'];

// Worker: "My tasks" (the backend already returns only tasks where he is assignee or reviewer).
// Manager/admin: "All tasks" with a "New task" button.
const TasksPage = () => {
  const {user} = useSession();
  const [status, setStatus] = useState('');
  const {data: tasks, error, loading} = useLoad(() => api.listTasks({status}), [status]);

  const isManager = user.role !== 'worker';

  return (
    <>
      <div className="page-head">
        <h1>{isManager ? 'All tasks' : 'My tasks'}</h1>
        <div className="actions">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            aria-label="Status filter"
          >
            <option value="">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s.replace('_', ' ')}
              </option>
            ))}
          </select>
          {isManager && (
            <Link className="button primary" to="/tasks/new">
              + New task
            </Link>
          )}
        </div>
      </div>

      <ErrorBox message={error} />
      {loading ? (
        <Loading />
      ) : (
        tasks && (
          <div className="card flush">
            <TaskTable
              tasks={tasks}
              user={user}
              emptyText={isManager ? 'No tasks yet.' : 'Nothing assigned to you yet.'}
            />
          </div>
        )
      )}
    </>
  );
};

export default TasksPage;
