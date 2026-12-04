import {statusText} from '../format';

export const StatusBadge = ({status}) => (
  <span className={`badge status-${status}`}>{statusText(status)}</span>
);

export const PriorityBadge = ({priority}) => (
  <span className={`badge priority-${priority}`}>{priority}</span>
);

export const ErrorBox = ({message}) =>
  message ? <div className="error-box">{message}</div> : null;

export const Loading = () => <p className="muted">Loading…</p>;

export const Empty = ({children}) => <p className="empty">{children}</p>;

export const Field = ({label, children}) => (
  <label className="field">
    <span>{label}</span>
    {children}
  </label>
);

// A small dialog box on top of the page (used for "Why send back?").
export const Modal = ({title, children, onClose}) => (
  <div className="modal-backdrop" onClick={onClose}>
    <div className="modal" role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
      <h3>{title}</h3>
      {children}
    </div>
  </div>
);
