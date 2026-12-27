import {api} from './api';
import {useLoad} from './useLoad';

// The users of the client, to choose a person from a list instead of typing a name.
// Only managers can load them, so use it only on the screens of managers.
export const useUsers = () => {
  const {data, error} = useLoad(() => api.listUsers());
  return {list: data, error};
};
