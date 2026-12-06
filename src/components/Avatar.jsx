// A round badge with the first letter of a user's name, like the avatars in Jira.
// The same name always gets the same color.
const COLORS = ['#184E58', '#2E7D6B', '#4D818D', '#3A5BA0', '#7A4E9E', '#A35A2A', '#2F6F3E'];

const colorFor = (name) => {
  let sum = 0;
  for (const letter of name) sum += letter.charCodeAt(0);
  return COLORS[sum % COLORS.length];
};

const Avatar = ({name, size = 26}) => {
  if (!name) {
    return (
      <span className="avatar avatar-empty" style={{width: size, height: size}} title="Unassigned">
        ?
      </span>
    );
  }
  return (
    <span
      className="avatar"
      style={{width: size, height: size, background: colorFor(name), fontSize: size * 0.45}}
      title={name}
    >
      {name[0].toUpperCase()}
    </span>
  );
};

export default Avatar;
