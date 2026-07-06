import { useState, useEffect } from 'react';
import { FiGrid } from 'react-icons/fi';
import CardShell from './CardShell';
import useCanvasStore from '../../store/useCanvasStore';

export default function BoardCard({ card, isSelected, zoom }) {
  const { updateCard, navigateIntoBoard, moveCardToBoard } = useCanvasStore();
  const content = card.content || {};

  /* Local title state — shows changes immediately without API */
  const [localTitle, setLocalTitle] = useState(content.title || '');
  const [dropOver,   setDropOver]   = useState(false);

  /* Keep local title in sync if card content is updated externally */
  useEffect(() => { setLocalTitle(content.title || ''); }, [content.title]);

  /* Commit title on blur: update card + rename linked sub-board if it exists */
  const commitTitle = () => {
    const trimmed = localTitle.trim();
    if (trimmed === content.title) return; /* no change */
    updateCard(card.id, { content: { ...content, title: trimmed } });

    /* Also rename the linked sub-board so TopBar stays in sync */
    if (content.linkedBoardId && trimmed) {
      fetch(`/api/boards/${content.linkedBoardId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: trimmed }),
      }).catch(() => {});
    }
  };

  const handleOpen = (e) => {
    e.stopPropagation();
    navigateIntoBoard(card.id);
  };

  /* ── accept Note drops — move note into this board's sub-board ── */
  const handleDragOver = (e) => {
    if (!e.dataTransfer.types.includes('merge-card-id')) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDropOver(true);
  };

  const handleDragLeave = (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) setDropOver(false);
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDropOver(false);
    const sourceId   = e.dataTransfer.getData('merge-card-id');
    const sourceType = e.dataTransfer.getData('merge-card-type');
    if (!sourceId || sourceType !== 'note') return;

    let linkedBoardId = content.linkedBoardId;
    if (!linkedBoardId) {
      try {
        const res = await fetch('/api/boards', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: localTitle || 'Board' }),
        });
        const data = await res.json();
        linkedBoardId = data.id;
        await updateCard(card.id, { content: { ...content, linkedBoardId } });
      } catch (err) {
        console.error('BoardCard drop: create board error', err);
        return;
      }
    }

    moveCardToBoard(sourceId, linkedBoardId);
  };

  return (
    <CardShell
      card={card}
      isSelected={isSelected}
      zoom={zoom}
      style={{
        background: dropOver
          ? 'linear-gradient(135deg,#ede9fe,#ddd6fe)'
          : 'linear-gradient(135deg,#f8f7ff,#eff0ff)',
      }}
    >
      <div
        className="board-card__inner"
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <div className="board-card__header">
          <div className="board-card__icon">
            <FiGrid size={16} />
          </div>
          <input
            className="board-card__title"
            value={localTitle}
            onChange={(e) => setLocalTitle(e.target.value)}
            onBlur={commitTitle}
            onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
            onMouseDown={(e) => e.stopPropagation()}
            placeholder="Board name…"
          />
        </div>

        <div className="board-card__preview">
          {dropOver ? (
            <span className="board-card__drop-hint">Drop to move inside</span>
          ) : (
            <span className="board-card__empty">
              {content.linkedBoardId ? 'Click Open to view' : 'Empty board'}
            </span>
          )}
        </div>

        <div className="board-card__footer">
          <span className="board-card__count">
            {content.linkedBoardId ? 'Sub-board' : '0 items'}
          </span>
          <button
            className="board-card__open"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={handleOpen}
          >
            Open →
          </button>
        </div>
      </div>
    </CardShell>
  );
}
