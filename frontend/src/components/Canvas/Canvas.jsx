import { useRef, useCallback, useEffect, useState } from 'react';
import useCanvasStore from '../../store/useCanvasStore';
import NoteCard  from '../cards/NoteCard';
import LinkCard  from '../cards/LinkCard';
import TodoCard  from '../cards/TodoCard';
import ImageCard from '../cards/ImageCard';
import BoardCard from '../cards/BoardCard';
import DrawCard  from '../cards/DrawCard';
import TableCard from '../cards/TableCard';
import VideoCard from '../cards/VideoCard';
import AudioCard from '../cards/AudioCard';
import LineShape from '../Draw/LineShape';
import ContextMenu from '../ContextMenu/ContextMenu';
import './Canvas.css';

const CARD_MAP = {
  note: NoteCard, link: LinkCard, todo: TodoCard, image: ImageCard,
  board: BoardCard, draw: DrawCard, video: VideoCard, audio: AudioCard, table: TableCard,
};

const SIDEBAR_W = 88;
const TOPBAR_H  = 48;

function getBgStyle(canvasBg) {
  const color = canvasBg.color || '#f4f4f6';
  switch (canvasBg.type) {
    case 'white':
      return { backgroundColor: '#ffffff', backgroundImage: 'none' };
    case 'dots':
      return {
        backgroundColor: color,
        backgroundImage: 'radial-gradient(circle, #c8c8d4 1.2px, transparent 1.2px)',
        backgroundSize: '26px 26px',
      };
    case 'grid':
      return {
        backgroundColor: color,
        backgroundImage:
          'linear-gradient(rgba(0,0,0,0.08) 1px, transparent 1px),' +
          'linear-gradient(90deg, rgba(0,0,0,0.08) 1px, transparent 1px)',
        backgroundSize: '26px 26px',
      };
    case 'custom':
      return { backgroundColor: color, backgroundImage: 'none' };
    default:
      return {
        backgroundColor: '#f4f4f6',
        backgroundImage: 'radial-gradient(circle, #c8c8d4 1.2px, transparent 1.2px)',
        backgroundSize: '26px 26px',
      };
  }
}

export default function Canvas() {
  const {
    cards, canvas, canvasBg,
    setZoom, setPan, clearSelection, setSelection, selectedIds, addCard, isDrawMode,
    lineFrom, lineTo, updateLineTo, endLineFrom, cancelLineFrom,
  } = useCanvasStore();

  const isPanning  = useRef(false);
  const panStart   = useRef({ x: 0, y: 0 });
  const panOrigin  = useRef({ x: 0, y: 0 });
  const wrapperRef = useRef(null);
  const marqueeStart = useRef(null);
  const suppressCanvasClick = useRef(false);

  const [ctxMenu, setCtxMenu] = useState(null);
  const [marquee, setMarquee] = useState(null);

  /* zoom */
  const handleWheel = useCallback(
    (e) => {
      e.preventDefault();
      if (isDrawMode) return;
      setZoom(canvas.zoom * (e.deltaY < 0 ? 1.1 : 0.9));
    },
    [canvas.zoom, setZoom, isDrawMode]
  );

  /* pan with middle-click or Alt+drag */
  const handleMouseDown = useCallback(
    (e) => {
      if (isDrawMode || lineFrom) return;
      const isMiddle  = e.button === 1;
      const isAltLeft = e.button === 0 && e.altKey;
      if (isMiddle || isAltLeft) {
        isPanning.current = true;
        panStart.current  = { x: e.clientX, y: e.clientY };
        panOrigin.current = { x: canvas.panX, y: canvas.panY };
        e.preventDefault();
        return;
      }

      if (e.button === 0 && e.target === e.currentTarget) {
        const rect = wrapperRef.current.getBoundingClientRect();
        const additive = e.ctrlKey || e.metaKey || e.shiftKey;
        marqueeStart.current = {
          clientX: e.clientX,
          clientY: e.clientY,
          additive,
          initialIds: additive ? selectedIds : [],
        };
        if (!additive) setSelection([]);
        setMarquee({ left: e.clientX - rect.left, top: e.clientY - rect.top, width: 0, height: 0 });
        e.preventDefault();
      }
    },
    [canvas.panX, canvas.panY, isDrawMode, lineFrom, selectedIds, setSelection]
  );

  const handleMouseMove = useCallback(
    (e) => {
      if (lineFrom) {
        const wx = (e.clientX - SIDEBAR_W - canvas.panX) / canvas.zoom;
        const wy = (e.clientY - TOPBAR_H  - canvas.panY) / canvas.zoom;
        updateLineTo(wx, wy);
        return;
      }
      if (marqueeStart.current) {
        const rect = wrapperRef.current.getBoundingClientRect();
        const start = marqueeStart.current;
        setMarquee({
          left: Math.min(start.clientX, e.clientX) - rect.left,
          top: Math.min(start.clientY, e.clientY) - rect.top,
          width: Math.abs(e.clientX - start.clientX),
          height: Math.abs(e.clientY - start.clientY),
        });
        return;
      }
      if (!isPanning.current) return;
      setPan(
        panOrigin.current.x + (e.clientX - panStart.current.x),
        panOrigin.current.y + (e.clientY - panStart.current.y)
      );
    },
    [setPan, lineFrom, canvas.panX, canvas.panY, canvas.zoom, updateLineTo]
  );

  const handleMouseUp = useCallback(
    (e) => {
      if (lineFrom) {
        const wx = (e.clientX - SIDEBAR_W - canvas.panX) / canvas.zoom;
        const wy = (e.clientY - TOPBAR_H  - canvas.panY) / canvas.zoom;
        endLineFrom(wx, wy);
        return;
      }
      if (marqueeStart.current) {
        const start = marqueeStart.current;
        const rect = wrapperRef.current.getBoundingClientRect();
        const moved = Math.abs(e.clientX - start.clientX) > 4 || Math.abs(e.clientY - start.clientY) > 4;
        if (moved) {
          const x1 = (Math.min(start.clientX, e.clientX) - rect.left - canvas.panX) / canvas.zoom;
          const y1 = (Math.min(start.clientY, e.clientY) - rect.top - canvas.panY) / canvas.zoom;
          const x2 = (Math.max(start.clientX, e.clientX) - rect.left - canvas.panX) / canvas.zoom;
          const y2 = (Math.max(start.clientY, e.clientY) - rect.top - canvas.panY) / canvas.zoom;
          const enclosed = Object.values(cards)
            .filter((card) => card.x < x2 && card.x + card.width > x1 && card.y < y2 && card.y + card.height > y1)
            .map((card) => card.id);
          setSelection(start.additive ? [...start.initialIds, ...enclosed] : enclosed);
          suppressCanvasClick.current = true;
        }
        marqueeStart.current = null;
        setMarquee(null);
        return;
      }
      isPanning.current = false;
    },
    [lineFrom, canvas.panX, canvas.panY, canvas.zoom, endLineFrom, cards, setSelection]
  );

  /* right-click context menu */
  const handleContextMenu = useCallback(
    (e) => {
      e.preventDefault();
      const canvasX = (e.clientX - SIDEBAR_W - canvas.panX) / canvas.zoom - 110;
      const canvasY = (e.clientY - TOPBAR_H  - canvas.panY) / canvas.zoom - 80;
      setCtxMenu({ screenX: e.clientX, screenY: e.clientY, canvasX, canvasY });
    },
    [canvas.panX, canvas.panY, canvas.zoom]
  );

  /* drop from sidebar */
  const handleDrop = useCallback(
    (e) => {
      e.preventDefault();
      const type = e.dataTransfer.getData('card-type');
      if (!type) return;
      const x = (e.clientX - SIDEBAR_W - canvas.panX) / canvas.zoom - 110;
      const y = (e.clientY - TOPBAR_H  - canvas.panY) / canvas.zoom - 80;
      addCard(type, x, y);
    },
    [canvas.panX, canvas.panY, canvas.zoom, addCard]
  );

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [handleWheel]);

  const allCards  = Object.values(cards).sort((a, b) => (a.zIndex ?? 0) - (b.zIndex ?? 0));
  const lineCards = allCards.filter((c) => c.type === 'line');
  const regCards  = allCards.filter((c) => c.type !== 'line');

  return (
    <>
      <div
        ref={wrapperRef}
        className={`canvas-wrapper${isDrawMode ? ' canvas-wrapper--drawing' : ''}${lineFrom ? ' canvas-wrapper--connecting' : ''}`}
        style={getBgStyle(canvasBg)}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={(e) => { if (marqueeStart.current || isPanning.current) handleMouseUp(e); }}
        onContextMenu={handleContextMenu}
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        onClick={(e) => {
          if (suppressCanvasClick.current) {
            suppressCanvasClick.current = false;
            return;
          }
          if (e.target === e.currentTarget) {
            clearSelection();
            setCtxMenu(null);
            if (lineFrom) cancelLineFrom();
          }
        }}
      >
        {marquee && <div className="canvas-marquee" style={marquee} />}
        <div
          className="canvas-surface"
          style={{
            transform: `translate(${canvas.panX}px, ${canvas.panY}px) scale(${canvas.zoom})`,
            transformOrigin: '0 0',
          }}
        >
          {/* ── Regular cards ── */}
          {regCards.map((card) => {
            const CardComponent = CARD_MAP[card.type];
            if (!CardComponent) return null;
            return (
              <CardComponent
                key={card.id}
                card={card}
                isSelected={selectedIds.includes(card.id)}
                zoom={canvas.zoom}
              />
            );
          })}

          {/* ── SVG layer: line shapes + connection drag preview ── */}
          <svg
            className="canvas-line-layer"
            style={{
              position: 'absolute', inset: 0,
              width: '100%', height: '100%',
              overflow: 'visible',
              pointerEvents: 'none',
              zIndex: 500,
            }}
          >
            {lineCards.map((card) => (
              <LineShape
                key={card.id}
                card={card}
                isSelected={selectedIds.includes(card.id)}
                zoom={canvas.zoom}
              />
            ))}

            {/* Live preview while dragging a connection from a card handle */}
            {lineFrom && lineTo && (
              <g style={{ pointerEvents: 'none' }}>
                <line
                  x1={lineFrom.wx} y1={lineFrom.wy}
                  x2={lineTo.wx}   y2={lineTo.wy}
                  stroke="#6366f1" strokeWidth={2 / canvas.zoom}
                  strokeDasharray={`${6 / canvas.zoom} ${3 / canvas.zoom}`}
                  strokeLinecap="round" opacity={0.85}
                />
                <circle cx={lineFrom.wx} cy={lineFrom.wy} r={5 / canvas.zoom}
                  fill="#6366f1" opacity={0.8} />
                <circle cx={lineTo.wx}   cy={lineTo.wy}   r={5 / canvas.zoom}
                  fill="#6366f1" opacity={0.8} />
              </g>
            )}
          </svg>
        </div>
      </div>

      {ctxMenu && (
        <ContextMenu
          screenX={ctxMenu.screenX}
          screenY={ctxMenu.screenY}
          canvasX={ctxMenu.canvasX}
          canvasY={ctxMenu.canvasY}
          onClose={() => setCtxMenu(null)}
        />
      )}
    </>
  );
}
