import {api} from './api';
import {useLoad} from './useLoad';

// The client's workflows, so each task gets the buttons of its own workflow.
// If they cannot be loaded (for example a backend without GET /v1/workflows),
// this gives null and the screens fall back to the default workflow (see workflow.js).
export const useWorkflows = () => {
  const {data} = useLoad(() => api.listWorkflows().catch(() => null));
  return data;
};
