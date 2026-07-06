import { useCallback } from 'react';
import { FiX } from 'react-icons/fi';
import { useDrag, useResize } from '../../hooks/useDrag';
import useCanvasStore from '../../store/useCanvasStore';
import { getTextColor } from '../../utils/colors';
import { PRESET_LABELS } from './cardConstants';
import './cards.css';

function CommentCountBadge({ cardId }) {
  const { commentCounts, commentColors, openCommentsPanel } = useCanvasStore();
  const count = commentCounts[cardId] || 0;
  if (!count) return null;

  const color = commentColors[cardId] || '#2563eb';
  const open = (e) => {
    e.stopPropagation();
    const cardEl = document.getElementById(`card-${cardId}`);
    const rect = cardEl?.getBoundingClientRect() || e.currentTarget.getBoundingClientRect();
    openCommentsPanel(cardId, rect.right + 10, rect.top, rect.width);
  };

  return (
    <button
      className="card__comment-badge"
      style={{ '--comment-color': color, '--comment-text': getTextColor(color) }}
      onClick={open}
      title={`${count} comment${count === 1 ? '' : 's'}`}
    >
      <span>{count}</span>
    </button>
  );
}

const ANCHORS = ['top', 'right', 'bottom', 'left'];

function getAnchorWorld(card, anchor) {
  switch (anchor) {
    case 'top':    return { wx: card.x + card.width / 2,  wy: card.y };
    case 'right':  return { wx: card.x + card.width,       wy: card.y + card.height / 2 };
    case 'bottom': return { wx: card.x + card.width / 2,  wy: card.y + card.height };
    case 'left':   return { wx: card.x,                    wy: card.y + card.height / 2 };
    default:       return { wx: card.x + card.width,       wy: card.y + card.height / 2 };
  }
}

export default function CardShell({ card, isSelected, zoom, children, style = {}, noPad = false }) {
  const { selectCard, moveCard, resizeCard, deleteCard, startLineFrom } = useCanvasStore();

  const { handleMouseDown } = useDrag({
    zoom,
    onDragStart: () => selectCard(card.id),
    onDragEnd: (id, x, y) => moveCard(id, x, y),
  });

  const { handleResizeMouseDown } = useResize({
    zoom,
    onResizeEnd: (id, width, height) => resizeCard(id, width, height),
  });

  const handleConnectStart = useCallback((anchor, e) => {
    e.stopPropagation();
    e.preventDefault();
    const pos = getAnchorWorld(card, anchor);
    startLineFrom(card.id, anchor, pos.wx, pos.wy);
  }, [card, startLineFrom]);

  const bgColor  = card.content?.color    || null;
  const topColor = card.content?.topColor || null;
  const textColor = bgColor ? getTextColor(bgColor) : null;

  return (
    <div
      id={`card-${card.id}`}
      className={`card card--${card.type} ${isSelected ? 'card--selected' : ''}`}
      style={{
        left: card.x,
        top: card.y,
        width: card.width,
        height: card.height,
        zIndex: card.zIndex ?? 1,
        ...(bgColor ? { background: bgColor } : {}),
        ...(textColor ? { '--card-text': textColor } : {}),
        ...style,
      }}
      onClick={(e) => {
        e.stopPropagation();
        selectCard(card.id, e.metaKey || e.ctrlKey);
      }}
    >
      {/* ── Drag handle bar ── */}
      <div
        className="card__dragbar"
        style={
          topColor
            ? { background: topColor, borderBottomColor: 'rgba(0,0,0,0.10)' }
            : bgColor
              ? { background: bgColor, borderBottomColor: 'rgba(0,0,0,0.08)' }
              : {}
        }
        onMouseDown={(e) => handleMouseDown(e, card.id, card.x, card.y)}
      >
        <span className="card__type-pill">{card.type}</span>
        <button
          className="card__del-btn"
          onClick={(e) => { e.stopPropagation(); deleteCard(card.id); }}
          title="Delete"
        >
          <FiX size={11} />
        </button>
      </div>

      {/* ── Card content area ── */}
      <div className={`card__body ${noPad ? 'card__body--nopad' : ''}`}>
        {children}
      </div>

      {/* ── Labels + Reactions footer (shows only when set) ── */}
      {(() => {
        const labels    = card.content?.labels    || [];
        const customLabels = card.content?.customLabels || [];
        const reactions = card.content?.reactions || {};
        const activeRx  = Object.entries(reactions).filter(([, v]) => v > 0);
        if (!labels.length && !activeRx.length) return null;
        return (
          <div className="card__meta-footer">
            {labels.map((id) => {
              const lbl = PRESET_LABELS.find((l) => l.id === id) || customLabels.find((l) => l.id === id);
              if (!lbl) return null;
              return (
                <span key={id} className="card__label-chip" style={{ background: lbl.bg, color: lbl.color }}>
                  {lbl.text}
                </span>
              );
            })}
            {activeRx.map(([emoji, count]) => (
              <span key={emoji} className="card__reaction-chip">{emoji}{count > 1 && <b>{count}</b>}</span>
            ))}
          </div>
        );
      })()}

      {/* ── Connection handle dots (appear on hover, drag to create line) ── */}
      <CommentCountBadge cardId={card.id} />

      {ANCHORS.map((anchor) => (
        <div
          key={anchor}
          className={`card__conn-dot card__conn-dot--${anchor}`}
          onMouseDown={(e) => handleConnectStart(anchor, e)}
          title="Drag to connect"
        />
      ))}

      {/* ── Resize grip ── */}
      <div
        className="card__resize"
        onMouseDown={(e) => handleResizeMouseDown(e, card.id, card.width, card.height)}
        title="Resize"
      >
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
          <path d="M2 9L9 2M5 9L9 5M9 9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
        </svg>
      </div>
    </div>
  );
}
