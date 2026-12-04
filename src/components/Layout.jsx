import {NavLink, Navigate, Outlet, useNavigate} from 'react-router';
import {useSession} from '../session';

// The header with the menu, shown on every screen after "Who are you?".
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
    <div className="app">
      <header className="topbar">
        <div className="brand">Task Service</div>
        <nav>
          {isManager && <NavLink to="/projects">Projects</NavLink>}
          <NavLink to="/tasks" end>
            {isManager ? 'All tasks' : 'My tasks'}
          </NavLink>
          {user.role === 'admin' && <NavLink to="/workflows/new">New workflow</NavLink>}
        </nav>
        <div className="user">
          <span className="user-name">{user.name}</span>
          <span className="role-tag">{user.role}</span>
          <button className="link-button" onClick={switchUser}>
            Switch user
          </button>
        </div>
      </header>
      <main className="page">
        <Outlet />
      </main>
    </div>
  );
};

export default Layout;
