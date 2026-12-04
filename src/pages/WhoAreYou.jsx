import {useState} from 'react';
import {Navigate, useNavigate} from 'react-router';
import {Field} from '../components/ui';
import {homeFor, useSession} from '../session';

// The people from the demo video, to switch quickly.
const QUICK_PICKS = [
  {name: 'ahmed', role: 'worker'},
  {name: 'faisal', role: 'worker'},
  {name: 'ali', role: 'manager'},
  {name: 'omar', role: 'admin'},
];

const WhoAreYou = () => {
  const {user, changeUser} = useSession();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [role, setRole] = useState('worker');

  if (user) return <Navigate to={homeFor(user.role)} replace />;

  const start = (next) => {
    changeUser(next);
    navigate(homeFor(next.role));
  };

  const submit = (event) => {
    event.preventDefault();
    start({name: name.trim().toLowerCase(), role});
  };

  return (
    <div className="center-screen">
      <form className="card login-card" onSubmit={submit}>
        <h1>Who are you?</h1>
        <p className="muted">
          The task service has no login. Pick a name and a role; they are sent with every request.
        </p>
        <Field label="Name">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="ahmed"
            required
          />
        </Field>
        <Field label="Role">
          <select value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="worker">worker</option>
            <option value="manager">manager</option>
            <option value="admin">admin</option>
          </select>
        </Field>
        <button className="primary" type="submit" disabled={!name.trim()}>
          Continue
        </button>

        <div className="quick-picks">
          <span className="muted">Quick pick:</span>
          {QUICK_PICKS.map((pick) => (
            <button type="button" key={pick.name} className="chip" onClick={() => start(pick)}>
              {pick.name} <small>{pick.role}</small>
            </button>
          ))}
        </div>
      </form>
    </div>
  );
};

export default WhoAreYou;
