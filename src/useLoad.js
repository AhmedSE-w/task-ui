import {useEffect, useRef, useState} from 'react';

// Runs a request when the screen opens (and again when `deps` change)
// and keeps {data, error, loading}. reload() runs it again after the user changes something.
export const useLoad = (load, deps = []) => {
  const [state, setState] = useState({data: null, error: null, loading: true});
  const [version, setVersion] = useState(0);

  // Always call the newest `load` without making it a reason to run again.
  const loadRef = useRef(load);
  useEffect(() => {
    loadRef.current = load;
  });

  const key = JSON.stringify(deps);

  useEffect(() => {
    let active = true; // ignore an old answer if the screen changed meanwhile
    loadRef
      .current()
      .then((data) => active && setState({data, error: null, loading: false}))
      .catch((error) => active && setState({data: null, error: error.message, loading: false}));
    return () => {
      active = false;
    };
  }, [key, version]);

  return {...state, reload: () => setVersion((v) => v + 1)};
};
