import {useEffect, useState} from 'react';
import {EXPIRED_EVENT, loadUser, saveUser} from './api';
import {SessionContext} from './session';

// Keeps the logged in user in memory and in localStorage (so a page refresh keeps it).
const SessionProvider = ({children}) => {
  const [user, setUser] = useState(loadUser);
  const [expired, setExpired] = useState(false);

  const change = (next, isExpired) => {
    saveUser(next);
    setUser(next);
    setExpired(isExpired);
  };

  // api.js sends this event when the backend no longer accepts the token.
  useEffect(() => {
    const onExpired = () => change(null, true);
    window.addEventListener(EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(EXPIRED_EVENT, onExpired);
  }, []);

  // All tabs share one saved login. When another tab logs in or out, show the same user here,
  // so the name on the screen is always the one the requests are sent with.
  useEffect(() => {
    const onStorage = () => setUser(loadUser());
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const logIn = ({token, user: {username, role}}) => change({name: username, role, token}, false);
  const logOut = () => change(null, false);

  return (
    <SessionContext.Provider value={{user, expired, logIn, logOut}}>
      {children}
    </SessionContext.Provider>
  );
};

export default SessionProvider;
