import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { FiX, FiTrash2, FiSend } from 'react-icons/fi';
import useCanvasStore from '../../store/useCanvasStore';
import './CommentsPanel.css';

const COMMENT_COLORS = ['#6366f1', '#2563eb', '#dc2626', '#ea580c', '#ca8a04', '#16a34a', '#9333ea'];

function formatTime(iso) {
  const d = new Date(iso);
  const diff = (Date.now() - d) / 1000;
  if (diff < 60)   return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return d.toLocaleDateString();
}

function Avatar({ name, size = 28 }) {
  const color = '#6366f1';
  const initials = name ? name[0].toUpperCase() : 'Y';
  return (
    <div
      className="cpanel__avatar"
      style={{ width: size, height: size, background: color, fontSize: size * 0.38 }}
    >
      {initials}
    </div>
  );
}

export default function CommentsPanel() {
  const { openComments, commentCache, commentColors, closeCommentsPanel, addComment, updateComment, updateCommentColor, deleteComment } = useCanvasStore();
  const [text,     setText]     = useState('');
  const [color, setColor] = useState('#6366f1');
  const [editingId, setEditingId] = useState(null);
  const inputRef  = useRef(null);
  const panelRef  = useRef(null);

  useEffect(() => {
    if (openComments) {
      setText('');
      setColor(commentColors[openComments.cardId] || '#6366f1');
      setEditingId(null);
      setTimeout(() => inputRef.current?.focus(), 80);
    }
  }, [openComments?.cardId]);

  /* close on outside click */
  useEffect(() => {
    if (!openComments) return;
    const handler = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) {
        if (e.target.closest?.('.card__comment-badge')) return;
        closeCommentsPanel();
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [openComments, closeCommentsPanel]);

  if (!openComments) return null;

  const { cardId, x, y, cardWidth = 0 } = openComments;
  const comments = commentCache[cardId] || [];

  /* keep panel inside viewport, aligned below the card */
  const PANEL_W = 300;
  const PANEL_H = 400;
  const left  = Math.max(8, Math.min(x, window.innerWidth  - PANEL_W - 12));
  const top   = Math.min(y,             window.innerHeight - PANEL_H - 12);
  /* arrow offset from panel left to card center */
  const arrowOffset = Math.max(16, Math.min(cardWidth / 2, PANEL_W - 16));

  const submit = async () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    if (editingId) {
      const updated = await updateComment(cardId, editingId, trimmed);
      if (updated) { setText(''); setEditingId(null); }
      return;
    }
    const added = await addComment(cardId, trimmed, color);
    if (added) setText('');
  };

  const changeBadgeColor = async (nextColor) => {
    setColor(nextColor);
    const latest = comments[comments.length - 1];
    if (latest) await updateCommentColor(cardId, latest.id, nextColor);
  };

  return createPortal(
    <div
      ref={panelRef}
      className="cpanel"
      style={{ left, top, '--arrow-offset': `${arrowOffset}px` }}
      onMouseDown={(e) => e.stopPropagation()}
    >
      {/* Up-arrow pointing to card above */}
      <div className="cpanel__arrow" />

      {/* Header */}
      <div className="cpanel__header">
        <div className="cpanel__title">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
          </svg>
          Comments
          {comments.length > 0 && <span className="cpanel__count">{comments.length}</span>}
        </div>
        <button className="cpanel__close" onClick={closeCommentsPanel} title="Close">
          <FiX size={13} />
        </button>
      </div>

      {/* Comment list */}
      <div className="cpanel__list">
        {comments.length === 0 ? (
          <div className="cpanel__empty">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#c8c8e0" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
            </svg>
            <span>No comments yet</span>
          </div>
        ) : (
          comments.map((c) => (
            <div key={c.id} className="cpanel__comment">
              <Avatar name={c.author} />
              <div className="cpanel__body">
                <div className="cpanel__meta">
                  <span className="cpanel__author">{c.author}</span>
                  {c.assignee && c.assignee !== c.author && (
                    <span className="cpanel__assigned-to">
                      → <span style={{ color: ASSIGNEES.find(a => a.name === c.assignee)?.color || '#888' }}>{c.assignee}</span>
                    </span>
                  )}
                  <span className="cpanel__time">{formatTime(c.createdAt)}</span>
                </div>
                <p className="cpanel__text">{c.text}</p>
                <div className="cpanel__actions">
                  <button onClick={() => { setEditingId(c.id); setText(c.text); inputRef.current?.focus(); }}>Edit</button>
                  <button onClick={() => { setEditingId(null); setText(`@${c.author} `); inputRef.current?.focus(); }}>Reply</button>
                </div>
              </div>
              <button
                className="cpanel__del"
                onClick={() => deleteComment(cardId, c.id)}
                title="Delete"
              >
                <FiTrash2 size={10} />
              </button>
            </div>
          ))
        )}
      </div>

      {/* Compose area */}
      <div className="cpanel__compose">
        <div className="cpanel__color-row">
          <span className="cpanel__assign-label">Badge</span>
          <div className="cpanel__color-options">
            {COMMENT_COLORS.map((option) => (
              <button
                key={option}
                type="button"
                className={`cpanel__color-swatch${color === option ? ' cpanel__color-swatch--active' : ''}`}
                style={{ background: option }}
                onClick={() => changeBadgeColor(option)}
                aria-label="Change comment badge color"
              />
            ))}
            <label className="cpanel__custom-color" title="Custom badge color">
              <input type="color" value={color} onChange={(e) => changeBadgeColor(e.target.value)} />
            </label>
          </div>
        </div>

        {/* Text + send */}
        <div className="cpanel__input-row">
          <input
            ref={inputRef}
            className="cpanel__input"
            placeholder={editingId ? 'Edit comment…' : 'Write a comment…'}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(); }
              if (e.key === 'Escape') closeCommentsPanel();
            }}
            maxLength={500}
          />
          <button
            className="cpanel__send"
            onClick={submit}
            disabled={!text.trim()}
            title="Send (Enter)"
          >
            <FiSend size={13} />
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
