const ViewToggle = ({view, onChange}) => (
  <div className="segmented" role="group" aria-label="View">
    <button className={view === 'board' ? 'on' : ''} onClick={() => onChange('board')}>
      Board
    </button>
    <button className={view === 'list' ? 'on' : ''} onClick={() => onChange('list')}>
      List
    </button>
  </div>
);

export default ViewToggle;
