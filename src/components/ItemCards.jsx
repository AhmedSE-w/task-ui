import {useEffect, useRef} from 'react';

// The items of the new task(s): one card per task, with one box per item inside it.
// `perTask` = how many items go in each task. Without it, all the items go in one task.
const ItemCards = ({ids, onChange, perTask = Infinity}) => {
  const listRef = useRef(null);
  const focusAt = useRef(null); // the box to type in next, after adding one

  useEffect(() => {
    if (focusAt.current === null) return;
    listRef.current.querySelectorAll('input')[focusAt.current]?.focus();
    focusAt.current = null;
  });

  const insertAfter = (index, newIds) => {
    onChange([...ids.slice(0, index + 1), ...newIds, ...ids.slice(index + 1)]);
    focusAt.current = index + newIds.length;
  };

  const onKeyDown = (event, index) => {
    if (event.key !== 'Enter') return;
    event.preventDefault(); // Enter adds the next item, it must not send the form
    if (ids[index].trim()) insertAfter(index, ['']);
  };

  // Many ids copied from a file (one per line) fill one box each.
  const onPaste = (event, index) => {
    const lines = event.clipboardData
      .getData('text')
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    if (lines.length < 2) return;
    event.preventDefault();
    const before = ids[index].trim() ? ids.slice(0, index + 1) : ids.slice(0, index);
    onChange([...before, ...lines, ...ids.slice(index + 1)]);
    focusAt.current = before.length + lines.length - 1;
  };

  // Empty boxes are not sent, so they don't count when a card fills up.
  const cards = [];
  let filled = perTask;
  ids.forEach((id, index) => {
    if (index === 0 || filled === perTask) {
      cards.push([]);
      filled = 0;
    }
    cards.at(-1).push({id, index});
    if (id.trim()) filled += 1;
  });

  return (
    <div className="stack item-cards" ref={listRef}>
      {cards.map((items, cardIndex) => (
        <div className="item-card" key={cardIndex}>
          <strong className="small">
            {perTask === Infinity ? 'Items' : `Task ${cardIndex + 1}`}
          </strong>
          {items.map(({id, index}) => (
            <div className="item-row" key={index}>
              <input
                value={id}
                onChange={(event) =>
                  onChange(ids.map((old, i) => (i === index ? event.target.value : old)))
                }
                onKeyDown={(event) => onKeyDown(event, index)}
                onPaste={(event) => onPaste(event, index)}
                placeholder="12345"
                aria-label={`Item ${index + 1}`}
              />
              <button
                type="button"
                onClick={() => onChange(ids.filter((_, i) => i !== index))}
                disabled={ids.length === 1}
                aria-label={`Remove item ${index + 1}`}
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      ))}
      <div>
        <button type="button" onClick={() => insertAfter(ids.length - 1, [''])}>
          + Add item
        </button>
      </div>
    </div>
  );
};

export default ItemCards;
