// A user id is the username of the person: English letters, numbers,
// dot, dash or underscore, always in lower case.

const USER_ID_PATTERN = '[A-Za-z0-9._\\-]+';

export const ROLES = ['worker', 'manager', 'admin'];

export const isUserId = (text) => new RegExp(`^${USER_ID_PATTERN}$`).test(text);

export const toUserId = (text) => text.trim().toLowerCase();
