// One place that talks to the task service.
// Every request carries the api key of this app and the token of the logged in user.
import {ROLES, isUserId} from './users';

const API_KEY = import.meta.env.VITE_API_KEY || 'portal-dev-key';

// On a developer's machine the fix is a command to run; on the live site the visitor
// can only wait (a free server sleeps and takes about a minute to wake up).
const DEV = import.meta.env.DEV;
const USER_KEY = 'task-ui-user';
export const EXPIRED_EVENT = 'login-expired';

// The saved user comes from the browser's storage, so it may be broken or old.
// A bad value must not crash the app: treat it as "nobody logged in".
export const loadUser = () => {
  try {
    const user = JSON.parse(localStorage.getItem(USER_KEY));
    return user?.token && isUserId(user.name) && ROLES.includes(user.role) ? user : null;
  } catch {
    return null;
  }
};

export const saveUser = (user) => {
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  else localStorage.removeItem(USER_KEY);
};

export const request = async (path, {method = 'GET', body} = {}) => {
  const user = loadUser();
  let response;
  try {
    response = await fetch(path, {
      method,
      headers: {
        'content-type': 'application/json',
        'x-api-key': API_KEY,
        ...(user && {authorization: `Bearer ${user.token}`}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    // fetch itself fails only when nothing answers at all
    // (no network, or the dev server was stopped), so say that instead of "Failed to fetch".
    throw new Error(
      DEV
        ? 'Cannot reach the server. Check your connection and that pnpm dev is running.'
        : 'Cannot reach the server. Check your internet connection and try again.',
    );
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    // The backend always answers errors as {error: "..."}.
    // An error with no JSON at all means the backend itself did not answer
    // (Vite's proxy then replies 500 with an empty body).
    if (!data && response.status >= 500) {
      throw new Error(
        DEV
          ? 'The task service is not answering. Is it running? (docker compose up -d)'
          : 'The server is waking up. Please wait a minute and try again.',
      );
    }
    // The token expired or is not valid any more: go back to the login screen.
    if (response.status === 401 && user) window.dispatchEvent(new Event(EXPIRED_EVENT));
    throw new Error(data?.error || `Request failed (${response.status})`);
  }
  return data;
};

export const api = {
  login: (username, password) => request('/v1/login', {method: 'POST', body: {username, password}}),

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

  listUsers: () => request('/v1/users'),

  createWorkflow: (body) => request('/v1/workflows', {method: 'POST', body}),
  listWorkflows: () => request('/v1/workflows'),
};
