// One place that talks to the task service.
// Every request carries the 3 headers the backend's auth middleware asks for.

const API_KEY = import.meta.env.VITE_API_KEY || 'portal-dev-key';
const USER_KEY = 'task-ui-user';

export const loadUser = () => {
  const saved = localStorage.getItem(USER_KEY);
  return saved ? JSON.parse(saved) : null;
};

export const saveUser = (user) => {
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  else localStorage.removeItem(USER_KEY);
};

export const request = async (path, {method = 'GET', body} = {}) => {
  const user = loadUser();
  const response = await fetch(path, {
    method,
    headers: {
      'content-type': 'application/json',
      'x-api-key': API_KEY,
      'x-user-id': user?.name || '',
      'x-user-role': user?.role || '',
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    // The backend always answers errors as {error: "..."}
    throw new Error(data?.error || `Request failed (${response.status})`);
  }
  return data;
};

export const api = {
  listTasks: (filters = {}) => {
    const query = new URLSearchParams(
      Object.entries(filters).filter(([, value]) => value),
    ).toString();
    return request(`/v1/tasks${query ? `?${query}` : ''}`);
  },
  getTask: (id) => request(`/v1/tasks/${id}`),
  createTask: (body) => request('/v1/tasks', {method: 'POST', body}),
  createTasksBulk: (body) => request('/v1/tasks/bulk', {method: 'POST', body}),
  updateTask: (id, body) => request(`/v1/tasks/${id}`, {method: 'PATCH', body}),
  moveTask: (id, body) => request(`/v1/tasks/${id}/transition`, {method: 'POST', body}),
  assignTask: (id, assigneeId) =>
    request(`/v1/tasks/${id}/assign`, {method: 'POST', body: {assignee_id: assigneeId}}),
  decideItem: (id, itemId, body) =>
    request(`/v1/tasks/${id}/items/${itemId}/decision`, {method: 'POST', body}),
  listEvents: (id) => request(`/v1/tasks/${id}/events`),
  listComments: (id) => request(`/v1/tasks/${id}/comments`),
  addComment: (id, text) =>
    request(`/v1/tasks/${id}/comments`, {method: 'POST', body: {body: text}}),

  listProjects: () => request('/v1/projects'),
  getProject: (id) => request(`/v1/projects/${id}`),
  createProject: (body) => request('/v1/projects', {method: 'POST', body}),
  updateProject: (id, body) => request(`/v1/projects/${id}`, {method: 'PATCH', body}),
  splitProject: (id, splits) =>
    request(`/v1/projects/${id}/assign`, {method: 'POST', body: {splits}}),

  createWorkflow: (body) => request('/v1/workflows', {method: 'POST', body}),
};
