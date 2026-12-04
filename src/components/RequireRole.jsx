import {Navigate} from 'react-router';
import {homeFor, useSession} from '../session';

// Screens that only some roles need (for example "New workflow" for the admin).
// Anyone else who opens the link is sent to their own first screen,
// instead of seeing a form that the backend would refuse with 403.
const RequireRole = ({roles, children}) => {
  const {user} = useSession();
  if (!roles.includes(user.role)) return <Navigate to={homeFor(user.role)} replace />;
  return children;
};

export default RequireRole;
