import { useRef, useEffect, useLayoutEffect, useCallback, useState } from 'react';
import { FiEdit2, FiMinus, FiX, FiRotateCcw, FiCheck } from 'react-icons/fi';
import CardShell from './CardShell';
import useCanvasStore from '../../store/useCanvasStore';

/* ── Replay saved strokes with smooth quadratic curves ── */
function replayStrokes(canvas, strokes) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (const s of strokes || []) {
    if (!s.points || s.points.length < 1) continue;
    ctx.save();
    applyStyle(ctx, s);
    ctx.beginPath();
    if (s.points.length === 1) {
      ctx.arc(s.points[0].x, s.points[0].y, s.size / 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.moveTo(s.points[0].x, s.points[0].y);
      for (let i = 1; i < s.points.length - 1; i++) {
        const mx = (s.points[i].x + s.points[i + 1].x) / 2;
        const my = (s.points[i].y + s.points[i + 1].y) / 2;
        ctx.quadraticCurveTo(s.points[i].x, s.points[i].y, mx, my);
      }
      const last = s.points[s.points.length - 1];
      ctx.lineTo(last.x, last.y);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function applyStyle(ctx, s) {
  ctx.lineCap  = 'round';
  ctx.lineJoin = 'round';
  if (s.erase) {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.strokeStyle = 'rgba(0,0,0,1)';
    ctx.fillStyle   = 'rgba(0,0,0,1)';
    ctx.lineWidth   = s.size;
    ctx.globalAlpha = 1;
  } else if (s.highlight) {
    ctx.globalCompositeOperation = 'multiply';
    ctx.strokeStyle = s.color;
    ctx.fillStyle   = s.color;
    ctx.lineWidth   = s.size;
    ctx.globalAlpha = 0.35;
  } else {
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = s.color;
    ctx.fillStyle   = s.color;
    ctx.lineWidth   = s.size;
    ctx.globalAlpha = 1;
  }
}

const COLORS = ['#1a1a2e', '#e63946', '#f4a261', '#2a9d8f', '#3b82f6', '#8b5cf6', '#ffffff'];
const SIZES  = [2, 5, 10, 18];

/* ── Mini toolbar shown while in edit mode ── */
function SketchToolbar({ tool, setTool, color, setColor, size, setSize, onUndo, onClear, onDone }) {
  return (
    <div className="sketch-toolbar" onMouseDown={(e) => e.stopPropagation()}>
      {/* Tools */}
      <button
        className={`sketch-tb-btn ${tool === 'pen' ? 'sketch-tb-btn--active' : ''}`}
        onClick={() => setTool('pen')} title="Pen (P)"
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
        </svg>
      </button>
      <button
        className={`sketch-tb-btn ${tool === 'highlighter' ? 'sketch-tb-btn--active' : ''}`}
        onClick={() => setTool('highlighter')} title="Highlighter (H)"
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <path d="m9 11-6 6v3h3l6-6"/><path d="m22 2-3-3-9.5 9.5 3 3L22 2z" fill="currentColor" stroke="none" opacity=".4"/>
          <path d="m22 2-3-3-9.5 9.5 3 3L22 2z"/>
        </svg>
      </button>
      <button
        className={`sketch-tb-btn ${tool === 'eraser' ? 'sketch-tb-btn--active' : ''}`}
        onClick={() => setTool('eraser')} title="Eraser (E)"
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <path d="M20 20H7L3 16l10-10 7 7-2.5 2.5"/><path d="M6.0 11.0 l7 7"/>
        </svg>
      </button>

      <div className="sketch-tb-sep" />

      {/* Color swatches */}
      {COLORS.map((c) => (
        <button
          key={c}
          className={`sketch-color-dot ${color === c ? 'sketch-color-dot--active' : ''}`}
          style={{ background: c, border: c === '#ffffff' ? '1.5px solid #ccc' : 'none' }}
          onClick={() => { setColor(c); if (tool === 'eraser') setTool('pen'); }}
          title={c}
        />
      ))}

      <div className="sketch-tb-sep" />

      {/* Size */}
      {SIZES.map((s) => (
        <button
          key={s}
          className={`sketch-size-btn ${size === s ? 'sketch-size-btn--active' : ''}`}
          onClick={() => setSize(s)}
          title={`Size ${s}`}
        >
          <span style={{ width: Math.max(3, s * 0.7), height: Math.max(3, s * 0.7), borderRadius: '50%', background: 'currentColor', display: 'block' }} />
        </button>
      ))}

      <div className="sketch-tb-sep" />

      <button className="sketch-tb-btn" onClick={onUndo} title="Undo (Ctrl+Z)"><FiRotateCcw size={12} /></button>
      <button className="sketch-tb-btn sketch-tb-btn--danger" onClick={onClear} title="Clear all"><FiX size={12} /></button>

      <div style={{ flex: 1 }} />

      <button className="sketch-tb-btn sketch-tb-btn--done" onClick={onDone} title="Done (Escape)">
        <FiCheck size={12} /> Done
      </button>
    </div>
  );
}

export default function DrawCard({ card, isSelected, zoom }) {
  const { updateCard } = useCanvasStore();
  const canvasRef   = useRef(null);
  const wrapperRef  = useRef(null);
  const strokesRef  = useRef([]);   /* live strokes during edit */
  const currentRef  = useRef(null); /* stroke being drawn */
  const drawingRef  = useRef(false);

  const [editing, setEditing] = useState(false);
  const [tool,    setTool]    = useState('pen');
  const [color,   setColor]   = useState('#1a1a2e');
  const [size,    setSize]    = useState(5);

  /* ── Sync canvas buffer size to wrapper ── */
  const syncSize = useCallback(() => {
    const canvas  = canvasRef.current;
    const wrapper = wrapperRef.current;
    if (!canvas || !wrapper) return;
    const w = wrapper.offsetWidth;
    const h = wrapper.offsetHeight;
    if (w > 0 && h > 0 && (canvas.width !== w || canvas.height !== h)) {
      canvas.width  = w;
      canvas.height = h;
      /* during edit always use the live ref; outside edit use saved content */
      const source = editingRef.current ? strokesRef.current : card.content?.strokes;
      replayStrokes(canvas, source);
    }
  }, [card.content?.strokes]);

  /* mirror editing state into a ref so syncSize can read it without a closure dep */
  const editingRef = useRef(false);
  useEffect(() => { editingRef.current = editing; }, [editing]);

  useLayoutEffect(() => { syncSize(); }, [syncSize, card.width, card.height, editing]);

  /* Replay saved strokes when not editing */
  useEffect(() => {
    if (!editing) replayStrokes(canvasRef.current, card.content?.strokes);
  }, [card.content?.strokes, editing]);

  /* ── Persist strokes to store immediately ── */
  const persistStrokes = useCallback((strokes) => {
    const { cards: allCards, updateCard: uc } = useCanvasStore.getState();
    const latest = allCards[card.id];
    uc(card.id, { content: { ...(latest?.content ?? card.content), strokes } });
  }, [card.id, card.content]);

  /* On enter edit mode, seed strokesRef with latest saved strokes */
  const enterEdit = useCallback(() => {
    const latest = useCanvasStore.getState().cards[card.id];
    const saved = latest?.content?.strokes || card.content?.strokes || [];
    strokesRef.current = JSON.parse(JSON.stringify(saved));
    setEditing(true);
  }, [card.id, card.content?.strokes]);

  /* On save, persist strokes */
  const saveEdit = useCallback(() => {
    updateCard(card.id, { content: { ...card.content, strokes: strokesRef.current } });
    setEditing(false);
  }, [card.id, card.content, updateCard]);

  /* On cancel (Escape), discard and replay saved */
  const cancelEdit = useCallback(() => {
    setEditing(false);
    strokesRef.current = [];
    setTimeout(() => replayStrokes(canvasRef.current, card.content?.strokes), 0);
  }, [card.content?.strokes]);

  /* Undo last stroke */
  const handleUndo = useCallback(() => {
    const newStrokes = strokesRef.current.slice(0, -1);
    strokesRef.current = newStrokes;
    replayStrokes(canvasRef.current, newStrokes);
    persistStrokes(newStrokes);
  }, [persistStrokes]);

  /* Clear all strokes */
  const handleClear = useCallback(() => {
    strokesRef.current = [];
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    persistStrokes([]);
  }, [persistStrokes]);

  /* Keyboard shortcuts while editing */
  useEffect(() => {
    if (!editing) return;
    const onKey = (e) => {
      if (e.key === 'Escape') { saveEdit(); return; }
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); handleUndo(); return; }
      if (e.key === 'p' || e.key === 'P') setTool('pen');
      if (e.key === 'e' || e.key === 'E') setTool('eraser');
      if (e.key === 'h' || e.key === 'H') setTool('highlighter');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [editing, saveEdit, handleUndo]);

  /* ── Drawing event handlers ── */
  const getPos = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    /* account for zoom: canvas CSS size ≠ canvas buffer size */
    const scaleX = canvas.width  / rect.width;
    const scaleY = canvas.height / rect.height;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top)  * scaleY,
    };
  };

  const onPointerDown = useCallback((e) => {
    if (!editing) return;
    e.stopPropagation();
    e.preventDefault();
    drawingRef.current = true;
    const pos = getPos(e);
    currentRef.current = {
      color,
      size: tool === 'highlighter' ? size * 4 : size,
      erase: tool === 'eraser',
      highlight: tool === 'highlighter',
      points: [pos],
    };
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx.save();
      applyStyle(ctx, currentRef.current);
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, currentRef.current.size / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }, [editing, tool, color, size]);

  const onPointerMove = useCallback((e) => {
    if (!editing || !drawingRef.current || !currentRef.current) return;
    e.preventDefault();
    const pos = getPos(e);
    const pts = currentRef.current.points;
    pts.push(pos);
    const len = pts.length;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.save();
    applyStyle(ctx, currentRef.current);
    ctx.beginPath();
    if (len === 2) {
      ctx.moveTo(pts[0].x, pts[0].y);
      ctx.lineTo(pts[1].x, pts[1].y);
    } else {
      const p0 = pts[len - 3], p1 = pts[len - 2], p2 = pts[len - 1];
      const m0x = (p0.x + p1.x) / 2, m0y = (p0.y + p1.y) / 2;
      const m1x = (p1.x + p2.x) / 2, m1y = (p1.y + p2.y) / 2;
      ctx.moveTo(m0x, m0y);
      ctx.quadraticCurveTo(p1.x, p1.y, m1x, m1y);
    }
    ctx.stroke();
    ctx.restore();
  }, [editing]);

  const onPointerUp = useCallback((e) => {
    if (!editing || !drawingRef.current) return;
    drawingRef.current = false;
    if (currentRef.current && currentRef.current.points.length >= 1) {
      const newStrokes = [...strokesRef.current, currentRef.current];
      strokesRef.current = newStrokes;
      replayStrokes(canvasRef.current, newStrokes);
      /* auto-save every completed stroke so clicks-away never lose work */
      persistStrokes(newStrokes);
    }
    currentRef.current = null;
  }, [editing, persistStrokes]);

  return (
    <CardShell card={card} isSelected={isSelected} zoom={zoom} noPad>
      {/* Mini toolbar — only in edit mode */}
      {editing && (
        <SketchToolbar
          tool={tool} setTool={setTool}
          color={color} setColor={setColor}
          size={size} setSize={setSize}
          onUndo={handleUndo}
          onClear={handleClear}
          onDone={saveEdit}
        />
      )}

      {/* Canvas area */}
      <div
        ref={wrapperRef}
        className={`draw-canvas-wrapper ${editing ? 'draw-canvas-wrapper--editing' : ''}`}
        onDoubleClick={!editing ? enterEdit : undefined}
        style={{ cursor: editing ? (tool === 'eraser' ? 'cell' : 'crosshair') : 'default' }}
      >
        <canvas
          ref={canvasRef}
          className="draw-canvas"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerLeave={onPointerUp}
          style={{ touchAction: 'none' }}
        />

        {/* Double-click hint when empty and not editing */}
        {!editing && !(card.content?.strokes?.length) && (
          <div className="sketch-hint">
            <FiEdit2 size={18} opacity={0.3} />
            <span>Double-click to sketch</span>
          </div>
        )}
      </div>
    </CardShell>
  );
}
