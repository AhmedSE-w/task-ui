// Pick one person from `users` (see useUsers.js).
// `hidden` = usernames that can't be picked (for example already in another row).
const UserSelect = ({users, value, onChange, empty = 'Nobody yet', hidden = [], ...rest}) => {
  let emptyText = empty;
  if (users.error) emptyText = 'The users could not be loaded';
  else if (!users.list) emptyText = 'Loading…';

  return (
    <select value={value} onChange={onChange} disabled={!users.list} {...rest}>
      <option value="">{emptyText}</option>
      {(users.list || [])
        .filter((user) => !hidden.includes(user.username))
        .map((user) => (
          <option key={user.username} value={user.username}>
            {user.name} ({user.role})
          </option>
        ))}
    </select>
  );
};

export default UserSelect;
