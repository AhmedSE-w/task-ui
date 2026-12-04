import {NavLink, Navigate, Outlet, useNavigate} from 'react-router';
import {useSession} from '../session';
import Avatar from './Avatar';

// Small line icons for the menu (drawn here, so there is no icon library to install).
const Icon = ({d}) => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d={d} />
  </svg>
);

const ICONS = {
  projects: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
  tasks: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
  workflow: 'M6 3v6M6 15v6M18 9v6M6 9a3 3 0 1 0 0 6M18 9a3 3 0 1 0 0-6M18 15a3 3 0 1 0 0 6',
  plus: 'M12 5v14M5 12h14',
};

// The left menu, like Jira and Linear, shown on every screen after "Who are you?".
// The menu shows what each role needs; the real permissions still live in the backend.
const Layout = () => {
  const {user, changeUser} = useSession();
  const navigate = useNavigate();

  if (!user) return <Navigate to="/" replace />;

  const isManager = user.role === 'manager' || user.role === 'admin';

  const switchUser = () => {
    changeUser(null);
    navigate('/');
  };

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">T</span>
          <span>Task Service</span>
        </div>

        <nav>
          <div className="nav-label">Work</div>
          {isManager && (
            <NavLink to="/projects">
              <Icon d={ICONS.projects} /> Projects
            </NavLink>
          )}
          <NavLink to="/tasks" end>
            <Icon d={ICONS.tasks} /> {isManager ? 'All tasks' : 'My tasks'}
          </NavLink>
          {isManager && (
            <NavLink to="/tasks/new">
              <Icon d={ICONS.plus} /> New task
            </NavLink>
          )}
          {user.role === 'admin' && (
            <>
              <div className="nav-label">Settings</div>
              <NavLink to="/workflows/new">
                <Icon d={ICONS.workflow} /> New workflow
              </NavLink>
            </>
          )}
        </nav>

        <div className="sidebar-user">
          <Avatar name={user.name} size={34} />
          <div className="sidebar-user-text">
            <strong>{user.name}</strong>
            <span>{user.role}</span>
          </div>
          <button className="switch" onClick={switchUser} title="Switch user">
            Switch
          </button>
        </div>
      </aside>

      <main className="page">
        <Outlet />
      </main>
    </div>
  );
};

export default Layout;
