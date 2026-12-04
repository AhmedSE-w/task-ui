import {statusText} from '../format';
import {Field} from './ui';

// Pick the workflow of new tasks. Empty = the client's default workflow.
// Hidden when there is nothing to choose (only the default workflow exists).
const WorkflowSelect = ({workflows, value, onChange}) => {
  const custom = (workflows || []).filter((workflow) => !workflow.is_default);
  if (!custom.length) return null;

  const chosen = custom.find((workflow) => workflow.id === value);
  return (
    <Field label="Workflow">
      <select value={value} onChange={onChange}>
        <option value="">Default</option>
        {custom.map((workflow) => (
          <option key={workflow.id} value={workflow.id}>
            {workflow.name}
          </option>
        ))}
      </select>
      {chosen && (
        <small className="muted">Statuses: {chosen.statuses.map(statusText).join(' → ')}</small>
      )}
    </Field>
  );
};

export default WorkflowSelect;
