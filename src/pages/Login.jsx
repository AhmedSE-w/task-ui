import {useState} from 'react';
import {Navigate} from 'react-router';
import {api} from '../api';
import {ErrorBox, Field} from '../components/ui';
import {homeFor, useSession} from '../session';
import {toUserId} from '../users';

const Login = () => {
  const {user, expired, logIn} = useSession();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [sending, setSending] = useState(false);

  if (user) return <Navigate to={homeFor(user.role)} replace />;

  const submit = async (event) => {
    event.preventDefault();
    setError(null);
    setSending(true);
    try {
      logIn(await api.login(toUserId(username), password));
    } catch (err) {
      setError(err.message);
      setPassword('');
      setSending(false);
    }
  };

  return (
    <div className="center-screen">
      <form className="card login-card" onSubmit={submit}>
        <div className="brand">
          <span className="brand-mark">T</span>
          <span>Task Service</span>
        </div>
        <h1>Log in</h1>
        {expired && !error && <p className="muted">Your login has expired. Please log in again.</p>}
        <ErrorBox message={error} />
        <Field label="Username">
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            autoCapitalize="none"
            autoFocus
            required
          />
        </Field>
        <Field label="Password">
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
        </Field>
        <button className="primary" type="submit" disabled={sending}>
          {sending ? 'Logging in…' : 'Log in'}
        </button>
      </form>
    </div>
  );
};

export default Login;
