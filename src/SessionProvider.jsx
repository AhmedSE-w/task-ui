import {useState} from 'react';
import {loadUser, saveUser} from './api';
import {SessionContext} from './session';

// Keeps the chosen user in memory and in localStorage (so a page refresh keeps it).
const SessionProvider = ({children}) => {
  const [user, setUser] = useState(loadUser);

  const changeUser = (next) => {
    saveUser(next);
    setUser(next);
  };

  return <SessionContext.Provider value={{user, changeUser}}>{children}</SessionContext.Provider>;
};

export default SessionProvider;
