import {createContext, useContext} from 'react';

// Who is using the UI right now: {name, role}.
// The task service has no login (the Portal does that), so the user picks it on the first screen.
export const SessionContext = createContext(null);

export const useSession = () => useContext(SessionContext);

export const homeFor = (role) =>
  role === 'admin' ? '/workflows/new' : role === 'manager' ? '/projects' : '/tasks';
