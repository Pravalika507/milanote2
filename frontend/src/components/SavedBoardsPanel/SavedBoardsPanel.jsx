import { FiCheck, FiClock, FiFolder, FiX } from 'react-icons/fi';
import useCanvasStore from '../../store/useCanvasStore';
import './SavedBoardsPanel.css';

function formatSavedTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() === new Date().getFullYear() ? undefined : 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export default function SavedBoardsPanel() {
  const {
    boardId,
    savedBoardsOpen,
    savedBoards,
    saveLogs,
    savedBoardsLoading,
    closeSavedBoards,
    loadBoard,
  } = useCanvasStore();

  if (!savedBoardsOpen) return null;

  return (
    <aside className="saved-boards" aria-label="Saved boards">
      <div className="saved-boards__header">
        <div>
          <div className="saved-boards__title">Saved boards</div>
          <div className="saved-boards__subtitle">Open a previous board</div>
        </div>
        <button className="saved-boards__close" onClick={closeSavedBoards} title="Close">
          <FiX size={15} />
        </button>
      </div>

      {savedBoardsLoading ? (
        <div className="saved-boards__state">Loading saved boards…</div>
      ) : savedBoards.length === 0 ? (
        <div className="saved-boards__state">
          <FiFolder size={28} />
          <span>No saved boards yet.</span>
        </div>
      ) : (
        <div className="saved-boards__scroll">
          <div className="saved-boards__section-label">Boards</div>
          <div className="saved-boards__list">
          {savedBoards.map((board) => {
            const current = board.id === boardId;
            return (
              <button
                key={board.id}
                className={`saved-boards__item${current ? ' saved-boards__item--current' : ''}`}
                onClick={() => current ? closeSavedBoards() : loadBoard(board.id)}
              >
                <span className="saved-boards__icon"><FiFolder size={17} /></span>
                <span className="saved-boards__meta">
                  <span className="saved-boards__name">{board.name || 'Untitled Board'}</span>
                  <span className="saved-boards__time">
                    <FiClock size={10} /> Last saved {formatSavedTime(board.updatedAt)}
                  </span>
                </span>
                {current && <span className="saved-boards__current"><FiCheck size={12} /> Current</span>}
              </button>
            );
          })}
          </div>

          <div className="saved-boards__section-label saved-boards__section-label--history">
            Save history
          </div>
          {saveLogs.length === 0 ? (
            <div className="saved-boards__empty-history">No save activity recorded yet.</div>
          ) : (
            <div className="saved-boards__history">
              {saveLogs.map((log) => (
                <button
                  key={log.id}
                  className="saved-boards__log"
                  onClick={() => log.boardId === boardId ? closeSavedBoards() : loadBoard(log.boardId)}
                >
                  <span className="saved-boards__log-dot" />
                  <span className="saved-boards__meta">
                    <span className="saved-boards__name">{log.boardName}</span>
                    <span className="saved-boards__time">
                      <FiClock size={10} /> {formatSavedTime(log.savedAt)} · {log.cardCount} {log.cardCount === 1 ? 'card' : 'cards'}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </aside>
  );
}
