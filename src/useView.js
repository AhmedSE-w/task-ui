import {useState} from 'react';

const KEY = 'task-ui-view';

// Remembers if the user likes the board or the list (kept after a page refresh).
export const useView = () => {
  const [view, setView] = useState(() => localStorage.getItem(KEY) || 'board');
  const change = (next) => {
    localStorage.setItem(KEY, next);
    setView(next);
  };
  return [view, change];
};
