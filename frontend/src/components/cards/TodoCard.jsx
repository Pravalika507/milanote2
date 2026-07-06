import { useState, useEffect } from 'react';
import { FiCheckSquare, FiPlus, FiX, FiCheck } from 'react-icons/fi';
import CardShell from './CardShell';
import AIEditor from '../AIEditor/AIEditor';
import useCanvasStore from '../../store/useCanvasStore';

function GripIcon() {
  return (
    <svg width="10" height="14" viewBox="0 0 10 14" fill="currentColor" style={{ display: 'block' }}>
      <circle cx="2.5" cy="2"  r="1.4"/><circle cx="7.5" cy="2"  r="1.4"/>
      <circle cx="2.5" cy="7"  r="1.4"/><circle cx="7.5" cy="7"  r="1.4"/>
      <circle cx="2.5" cy="12" r="1.4"/><circle cx="7.5" cy="12" r="1.4"/>
    </svg>
  );
}

export default function TodoCard({ card, isSelected, zoom }) {
  const { updateCard } = useCanvasStore();
  const content = card.content || { title: 'To-do', items: [] };
  const items   = content.items || [];

  const [localTitle, setLocalTitle] = useState(content.title || 'To-do');
  useEffect(() => { setLocalTitle(content.title || 'To-do'); }, [content.title]);
  const commitTitle = () => {
    if (localTitle.trim() !== content.title) save({ title: localTitle.trim() || 'To-do' });
  };

  /* note-drop state */
  const [noteDropOver, setNoteDropOver] = useState(false);

  /* todo-item drag state */
  const [dragItemId, setDragItemId] = useState(null);
  const [dropTarget,  setDropTarget] = useState(null);

  const save = (patch) =>
    updateCard(card.id, { content: { ...content, ...patch } });

  const addItem = () =>
    save({ items: [...items, { id: Date.now().toString(36), text: '', done: false }] });

  const toggle  = (id) =>
    save({ items: items.map((it) => it.id === id ? { ...it, done: !it.done } : it) });

  const setText = (id, text) =>
    save({ items: items.map((it) => it.id === id ? { ...it, text } : it) });

  const remove  = (id) =>
    save({ items: items.filter((it) => it.id !== id) });

  const doneCount = items.filter((i) => i.done).length;
  const pct       = items.length ? Math.round((doneCount / items.length) * 100) : 0;

  /* ── Note drag → sets description above todo items ── */
  const onNoteZoneDragOver = (e) => {
    if (!e.dataTransfer.types.includes('merge-card-id')) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    setNoteDropOver(true);
  };
  const onNoteZoneDragLeave = (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) setNoteDropOver(false);
  };
  const onNoteZoneDrop = (e) => {
    e.preventDefault();
    setNoteDropOver(false);
    const sourceText = e.dataTransfer.getData('merge-card-text');
    if (!sourceText) return;
    /* place note content as the description above todo items */
    save({ description: sourceText });
  };

  /* ── Todo-item drag-reorder / cross-card ── */
  const onItemDragStart = (e, item) => {
    e.stopPropagation();
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('todo-item-id',    item.id);
    e.dataTransfer.setData('todo-item-text',  item.text);
    e.dataTransfer.setData('todo-item-done',  String(item.done));
    e.dataTransfer.setData('todo-source-card', card.id);
    setDragItemId(item.id);
  };

  const onItemDragEnd = () => { setDragItemId(null); setDropTarget(null); };

  const getPos = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return e.clientY < rect.top + rect.height / 2 ? 'above' : 'below';
  };

  const onItemDragOver = (e, item) => {
    if (!e.dataTransfer.types.includes('todo-item-id')) return;
    e.preventDefault();
    e.stopPropagation();
    setDropTarget({ id: item.id, pos: getPos(e) });
  };

  const onItemDragLeave = (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) setDropTarget(null);
  };

  const applyDrop = (e, targetIdx) => {
    e.preventDefault();
    e.stopPropagation();
    const srcItemId = e.dataTransfer.getData('todo-item-id');
    const srcText   = e.dataTransfer.getData('todo-item-text');
    const srcDone   = e.dataTransfer.getData('todo-item-done') === 'true';
    const srcCardId = e.dataTransfer.getData('todo-source-card');
    const pos = dropTarget?.pos || 'below';
    setDropTarget(null);

    let insertAt = pos === 'above' ? targetIdx : targetIdx + 1;

    if (srcCardId === card.id) {
      const srcIdx = items.findIndex((i) => i.id === srcItemId);
      if (srcIdx === -1 || srcIdx === targetIdx) return;
      const next = [...items];
      const [moved] = next.splice(srcIdx, 1);
      if (srcIdx < insertAt) insertAt--;
      next.splice(insertAt, 0, moved);
      save({ items: next });
    } else {
      const newItem = {
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        text: srcText, done: srcDone,
      };
      const next = [...items];
      next.splice(insertAt, 0, newItem);
      save({ items: next });
      const { cards: allCards, updateCard: uc } = useCanvasStore.getState();
      const src = allCards[srcCardId];
      if (src) {
        uc(srcCardId, { content: { ...src.content, items: src.content.items.filter((i) => i.id !== srcItemId) } });
      }
    }
  };

  const onItemDrop = (e, item) => applyDrop(e, items.findIndex((i) => i.id === item.id));

  const onEndDragOver = (e) => {
    if (!e.dataTransfer.types.includes('todo-item-id')) return;
    e.preventDefault();
    e.stopPropagation();
    setDropTarget({ id: '__end__', pos: 'below' });
  };

  const onEndDrop = (e) => applyDrop(e, items.length);

  return (
    <CardShell card={card} isSelected={isSelected} zoom={zoom}>
      {/* Note-merge drop overlay */}
      <div
        className={`todo-drop-zone ${noteDropOver ? 'todo-drop-zone--active' : ''}`}
        onDragOver={onNoteZoneDragOver}
        onDragLeave={onNoteZoneDragLeave}
        onDrop={onNoteZoneDrop}
      >
        {noteDropOver && (
          <div className="todo-drop-hint">
            <FiCheckSquare size={22} />
            <span>Drop to set as description</span>
          </div>
        )}
      </div>

      {/* Header */}
      <div className="todo-header">
        <div className="todo-header-icon"><FiCheckSquare size={16} /></div>
        <input
          className="todo-title"
          value={localTitle}
          onChange={(e) => setLocalTitle(e.target.value)}
          onBlur={commitTitle}
          onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
          onMouseDown={(e) => e.stopPropagation()}
          placeholder="List title…"
        />
      </div>

      {/* ── Description / note area above items ── */}
      {(content.description !== undefined || noteDropOver) && (
        <div className="todo-description">
          <AIEditor
            content={content.description || ''}
            onChange={(html) => save({ description: html })}
            placeholder="Add a description or note…"
          />
          {content.description && (
            <button
              className="todo-desc-clear"
              onClick={(e) => { e.stopPropagation(); save({ description: '' }); }}
              title="Remove description"
              onMouseDown={(e) => e.stopPropagation()}
            >
              <FiX size={10} />
            </button>
          )}
        </div>
      )}

      {/* Show description toggle when no description yet */}
      {content.description === undefined && (
        <button
          className="todo-desc-add"
          onClick={(e) => { e.stopPropagation(); save({ description: '' }); }}
          onMouseDown={(e) => e.stopPropagation()}
        >
          <FiPlus size={11} /> Add note
        </button>
      )}

      {/* Items */}
      <div className="todo-list">
        {items.map((item, idx) => {
          const isAbove = dropTarget?.id === item.id && dropTarget?.pos === 'above';
          const isBelow = dropTarget?.id === item.id && dropTarget?.pos === 'below';
          return (
            <div
              key={item.id}
              className={[
                'todo-item',
                dragItemId === item.id ? 'todo-item--dragging'   : '',
                isAbove                ? 'todo-item--drop-above' : '',
                isBelow                ? 'todo-item--drop-below' : '',
              ].filter(Boolean).join(' ')}
              onDragOver={(e) => onItemDragOver(e, item)}
              onDragLeave={onItemDragLeave}
              onDrop={(e) => onItemDrop(e, item)}
            >
              <div
                className="todo-item__grip"
                draggable
                onDragStart={(e) => onItemDragStart(e, item)}
                onDragEnd={onItemDragEnd}
                onMouseDown={(e) => e.stopPropagation()}
                title="Drag to reorder or move to another card"
              >
                <GripIcon />
              </div>

              <div
                className={`todo-checkbox ${item.done ? 'todo-checkbox--checked' : ''}`}
                onClick={(e) => { e.stopPropagation(); toggle(item.id); }}
              >
                {item.done && <FiCheck size={10} strokeWidth={3} />}
              </div>

              <input
                className={`todo-item__text ${item.done ? 'todo-item__text--done' : ''}`}
                value={item.text}
                onChange={(e) => setText(item.id, e.target.value)}
                onMouseDown={(e) => e.stopPropagation()}
                placeholder="New item…"
              />

              <button
                className="todo-item__del"
                onClick={(e) => { e.stopPropagation(); remove(item.id); }}
              >
                <FiX size={12} />
              </button>
            </div>
          );
        })}

        <div
          className={`todo-list__end-drop ${dropTarget?.id === '__end__' ? 'todo-list__end-drop--active' : ''}`}
          onDragOver={onEndDragOver}
          onDragLeave={() => setDropTarget(null)}
          onDrop={onEndDrop}
        />
      </div>

      <button className="todo-add" onClick={addItem} onMouseDown={(e) => e.stopPropagation()}>
        <FiPlus size={13} /> Add item
      </button>

      {items.length > 0 && (
        <div className="todo-footer">
          <div className="todo-progress-track">
            <div className="todo-progress-fill" style={{ width: `${pct}%` }} />
          </div>
          <span className="todo-progress-text">{doneCount}/{items.length}</span>
        </div>
      )}
    </CardShell>
  );
}
