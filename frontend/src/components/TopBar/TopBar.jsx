import { useState, useRef } from 'react';
import { FiAlertCircle, FiCheck, FiChevronLeft, FiSave } from 'react-icons/fi';
import useCanvasStore from '../../store/useCanvasStore';
import './TopBar.css';

export default function TopBar() {
  const { boardName, boardStack, renameBoardName, navigateBack, saveBoard, saveStatus } = useCanvasStore();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft]     = useState('');
  const inputRef = useRef(null);

  const startEdit = () => {
    setDraft(boardName);
    setEditing(true);
    setTimeout(() => inputRef.current?.select(), 0);
  };

  const commit = () => {
    setEditing(false);
    if (draft.trim() && draft.trim() !== boardName) {
      renameBoardName(draft.trim());
    }
  };

  return (
    <div className="topbar">
      {/* Back button when inside a sub-board */}
      {boardStack.length > 0 && (
        <button className="topbar__back" onClick={navigateBack} title="Go back">
          <FiChevronLeft size={18} />
        </button>
      )}

      <div className="topbar__name-wrap">
        {/* Breadcrumb ancestors */}
        {boardStack.map((entry, i) => (
          <span key={i} className="topbar__crumb">
            <span className="topbar__crumb-name">{entry.boardName}</span>
            <span className="topbar__crumb-sep">›</span>
          </span>
        ))}

        {/* Current board name — editable */}
        {editing ? (
          <input
            ref={inputRef}
            className="topbar__name-input"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commit();
              if (e.key === 'Escape') setEditing(false);
            }}
            maxLength={80}
            autoFocus
          />
        ) : (
          <button className="topbar__name-btn" onClick={startEdit} title="Click to rename board">
            {boardStack.length === 0 && (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
                <rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>
              </svg>
            )}
            <span>{boardName}</span>
            <svg className="topbar__edit-icon" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
          </button>
        )}
      </div>

      <button
        className={`topbar__save topbar__save--${saveStatus}`}
        onClick={saveBoard}
        disabled={saveStatus === 'saving'}
        title="Save board"
      >
        {saveStatus === 'saved' ? <FiCheck size={15} /> :
          saveStatus === 'error' ? <FiAlertCircle size={15} /> : <FiSave size={15} />}
        <span>
          {saveStatus === 'saving' ? 'Saving…' :
            saveStatus === 'saved' ? 'Saved' :
              saveStatus === 'error' ? 'Try again' : 'Save'}
        </span>
      </button>
    </div>
  );
}
