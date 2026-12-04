// A user id travels in the x-user-id header, and a header can only carry English characters
// (an Arabic name makes every request fail). So user ids are English letters, numbers,
// dot, dash or underscore, always in lower case.

export const USER_ID_PATTERN = '[A-Za-z0-9._\\-]+';
export const USER_ID_HINT = 'English letters, numbers, dot, dash or underscore';

export const ROLES = ['worker', 'manager', 'admin'];

export const isUserId = (text) => new RegExp(`^${USER_ID_PATTERN}$`).test(text);

export const toUserId = (text) => text.trim().toLowerCase();
