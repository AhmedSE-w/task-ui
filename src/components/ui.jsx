import {useEffect, useRef} from 'react';
import {useNavigate} from 'react-router';
import {statusText} from '../format';

export const StatusBadge = ({status}) => (
  <span className={`badge status-${status}`}>{statusText(status)}</span>
);

export const PriorityBadge = ({priority}) => (
  <span className={`badge priority-${priority}`}>{priority}</span>
);

export const ErrorBox = ({message}) => {
  const ref = useRef(null);

  // An error can happen far down the page (for example under the items table),
  // so scroll the message into view, otherwise the user may never see it.
  useEffect(() => {
    if (message) ref.current?.scrollIntoView({behavior: 'smooth', block: 'nearest'});
  }, [message]);

  if (!message) return null;
  return (
    <div className="error-box" role="alert" ref={ref}>
      {message}
    </div>
  );
};

export const Loading = () => <p className="muted">Loading…</p>;

export const Empty = ({children}) => <p className="empty">{children}</p>;

export const Field = ({label, children}) => (
  <label className="field">
    <span>{label}</span>
    {children}
  </label>
);

// Go back to wherever the user came from (task list, board or project page).
// If the page was opened directly, there is nothing to go back to, so open `fallback`.
export const BackLink = ({fallback, children = '← Back'}) => {
  const navigate = useNavigate();
  const back = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate(fallback));
  return (
    <button type="button" className="link-button back-link" onClick={back}>
      {children}
    </button>
  );
};

// A small dialog box on top of the page (used for "Why send back?").
// Closes with the Escape key or a click outside the box.
export const Modal = ({title, children, onClose}) => {
  useEffect(() => {
    const onKey = (event) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <h3>{title}</h3>
        {children}
      </div>
    </div>
  );
};
