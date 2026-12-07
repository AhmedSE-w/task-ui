import {useNavigate} from 'react-router';
import {formatDate} from '../format';
import Avatar from './Avatar';
import {Empty, PriorityBadge, StatusBadge} from './ui';

// A table of tasks. Clicking a row opens Task details.
// On phones each row is shown as a small block instead (see .stack-table in index.css).
const TaskTable = ({tasks, user, emptyText = 'No tasks yet.'}) => {
  const navigate = useNavigate();

  if (!tasks.length) return <Empty>{emptyText}</Empty>;

  const myRole = (task) => {
    if (task.assignee_id === user.name) return 'assignee';
    if (task.reviewer_id === user.name) return 'reviewer';
    return null;
  };

  return (
    <table className="table clickable stack-table">
      <thead>
        <tr>
          <th>Title</th>
          <th>Status</th>
          <th>Priority</th>
          <th>Assignee</th>
          <th>Reviewer</th>
          <th>Due</th>
        </tr>
      </thead>
      <tbody>
        {tasks.map((task) => (
          <tr key={task.id} onClick={() => navigate(`/tasks/${task.id}`)}>
            <td>
              <div className="title-cell">{task.title}</div>
              <div className="sub">
                {task.task_type}
                {task.target_kind === 'batch' ? ' · batch' : ''}
                {myRole(task) && <span className="you-tag">you: {myRole(task)}</span>}
              </div>
            </td>
            <td>
              <StatusBadge status={task.status} />
            </td>
            <td>
              <PriorityBadge priority={task.priority} />
            </td>
            <td>
              <Person name={task.assignee_id} empty="unassigned" />
            </td>
            <td className="hide-on-phone">
              <Person name={task.reviewer_id} empty="-" />
            </td>
            <td data-label="Due:" className={task.due_date ? undefined : 'hide-on-phone'}>
              {formatDate(task.due_date)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
};

const Person = ({name, empty}) =>
  name ? (
    <span className="person">
      <Avatar name={name} size={22} />
      {name}
    </span>
  ) : (
    <span className="muted">{empty}</span>
  );

export default TaskTable;
