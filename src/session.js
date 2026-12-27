import {createContext, useContext} from 'react';

// Who is logged in right now: {name, role, token}.
// The role here only decides what to show. The backend reads the real one from the token.
export const SessionContext = createContext(null);

export const useSession = () => useContext(SessionContext);

export const homeFor = (role) =>
  role === 'admin' ? '/workflows/new' : role === 'manager' ? '/projects' : '/tasks';
