import { useRef, useCallback, useState, useEffect } from 'react';
import useCanvasStore from '../../store/useCanvasStore';
import './DrawOverlay.css';

const SIDEBAR_W = 88;
const TOPBAR_H  = 48; /* must match draw-overlay top: 48px */

const COLORS = [
  /* Neutrals */
  '#000000', '#374151', '#6b7280', '#9ca3af', '#d1d5db', '#ffffff',
  /* Reds */
  '#7f1d1d', '#dc2626', '#ef4444', '#f87171', '#fca5a5', '#fee2e2',
  /* Oranges / Yellows */
  '#78350f', '#d97706', '#f59e0b', '#fbbf24', '#fde68a', '#fef3c7',
  /* Greens */
  '#14532d', '#16a34a', '#22c55e', '#4ade80', '#86efac', '#dcfce7',
  /* Blues */
  '#1e3a5f', '#1d4ed8', '#3b82f6', '#60a5fa', '#93c5fd', '#dbeafe',
  /* Purples / Pinks */
  '#4c1d95', '#7c3aed', '#8b5cf6', '#a78bfa', '#ec4899', '#f9a8d4',
];

const SIZES = [2, 5, 12];
const TOOLS = ['pen', 'eraser', 'highlighter'];

function replayStrokes(cvs, strokes) {
  if (!cvs) return;
  const ctx = cvs.getContext('2d');
  ctx.clearRect(0, 0, cvs.width, cvs.height);
  for (const s of strokes) {
    if (!s.points || s.points.length < 2) continue;
    ctx.save();
    applyStyle(ctx, s);
    ctx.beginPath();
    ctx.moveTo(s.points[0].x, s.points[0].y);
    if (s.points.length === 2) {
      ctx.lineTo(s.points[1].x, s.points[1].y);
    } else {
      for (let i = 1; i < s.points.length - 1; i++) {
        const mx = (s.points[i].x + s.points[i + 1].x) / 2;
        const my = (s.points[i].y + s.points[i + 1].y) / 2;
        ctx.quadraticCurveTo(s.points[i].x, s.points[i].y, mx, my);
      }
      const last = s.points[s.points.length - 1];
      ctx.lineTo(last.x, last.y);
    }
    ctx.stroke();
    ctx.restore();
  }
}

function applyStyle(ctx, s) {
  ctx.lineCap  = 'round';
  ctx.lineJoin = 'round';
  if (s.erase) {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.strokeStyle = 'rgba(0,0,0,1)';
    ctx.lineWidth   = s.size;
    ctx.globalAlpha = 1;
  } else if (s.highlight) {
    ctx.globalCompositeOperation = 'multiply';
    ctx.strokeStyle = s.color;
    ctx.lineWidth   = s.size;
    ctx.globalAlpha = 0.35;
  } else {
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = s.color;
    ctx.lineWidth   = s.size;
    ctx.globalAlpha = 1;
  }
}

export default function DrawOverlay() {
  const { canvas: { zoom, panX, panY }, exitDrawMode, addCard } = useCanvasStore();

  const canvasRef    = useRef(null);
  const strokesRef   = useRef([]);
  const redoStackRef = useRef([]);

  const toolRef   = useRef('pen');
  const colorRef  = useRef('#1a1a1a');
  const sizeRef   = useRef(5);
  const saveRef   = useRef(null); /* stable ref to doSave, set below */

  const [tool,        setTool]        = useState('pen');
  const [color,       setColor]       = useState('#1a1a1a');
  const [size,        setSize]        = useState(5);
  const [showPalette, setShowPalette] = useState(false);

  useEffect(() => { toolRef.current  = tool;  }, [tool]);
  useEffect(() => { colorRef.current = color; }, [color]);
  useEffect(() => { sizeRef.current  = size;  }, [size]);

  const syncSize = useCallback(() => {
    const cvs = canvasRef.current;
    if (!cvs) return;
    /* buffer dimensions must match the overlay's CSS display size exactly
       so that e.clientX - rect.left maps 1:1 to canvas buffer pixels */
    cvs.width  = window.innerWidth  - SIDEBAR_W;
    cvs.height = window.innerHeight - TOPBAR_H;
    replayStrokes(cvs, strokesRef.current);
  }, []);

  useEffect(() => {
    syncSize();
    window.addEventListener('resize', syncSize);
    return () => window.removeEventListener('resize', syncSize);
  }, [syncSize]);

  useEffect(() => {
    const handle = (e) => {
      if (e.key === 'Escape') { handleDiscard(); return; }
      if (e.key === 'p' || e.key === 'P') { setTool('pen'); return; }
      if (e.key === 'e' || e.key === 'E') { setTool('eraser'); return; }
      if (e.key === 'h' || e.key === 'H') { setTool('highlighter'); return; }
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); handleUndo(); return; }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.shiftKey && e.key === 'z'))) {
        e.preventDefault(); handleRedo(); return;
      }
      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) handleSave();
    };
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, []);

  const handleMouseDown = useCallback((e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();

    const cvs = canvasRef.current;
    const ctx = cvs?.getContext('2d');
    if (!cvs || !ctx) return;

    const rect   = cvs.getBoundingClientRect();
    const pxX    = e.clientX - rect.left;
    const pxY    = e.clientY - rect.top;

    /* click on existing card → exit draw mode */
    const { canvas: cam, cards, exitDrawMode: exit, selectCard } = useCanvasStore.getState();
    const worldX = (pxX - cam.panX) / cam.zoom;
    const worldY = (pxY - cam.panY) / cam.zoom;
    const hitCard = Object.values(cards).find(
      (c) => c.type !== 'draw' &&
             worldX >= c.x && worldX <= c.x + c.width &&
             worldY >= c.y && worldY <= c.y + c.height
    );
    if (hitCard) {
      /* auto-save any drawn strokes before exiting draw mode */
      saveRef.current?.();
      setTimeout(() => {
        selectCard(hitCard.id);
        const el = document.getElementById(`card-${hitCard.id}`);
        el?.querySelector('input, textarea, [contenteditable]')?.focus();
      }, 60);
      return;
    }

    const points = [{ x: pxX, y: pxY }];

    const onMove = (ev) => {
      const pt = { x: ev.clientX - rect.left, y: ev.clientY - rect.top };
      points.push(pt);

      const len = points.length;
      if (len < 2) return;

      ctx.save();
      const currentTool = toolRef.current;
      const strokeMeta = {
        erase:     currentTool === 'eraser',
        highlight: currentTool === 'highlighter',
        color:     colorRef.current,
        size:      currentTool === 'eraser' ? sizeRef.current * 3 : sizeRef.current,
      };
      applyStyle(ctx, strokeMeta);

      ctx.beginPath();
      if (len === 2) {
        /* First segment: straight line */
        ctx.moveTo(points[0].x, points[0].y);
        ctx.lineTo(points[1].x, points[1].y);
      } else {
        /* Smooth segment using midpoint algorithm — same as replay */
        const p0 = points[len - 3];
        const p1 = points[len - 2];
        const p2 = points[len - 1];
        const m0x = (p0.x + p1.x) / 2;
        const m0y = (p0.y + p1.y) / 2;
        const m1x = (p1.x + p2.x) / 2;
        const m1y = (p1.y + p2.y) / 2;
        ctx.moveTo(m0x, m0y);
        ctx.quadraticCurveTo(p1.x, p1.y, m1x, m1y);
      }

      ctx.stroke();
      ctx.restore();
    };

    const onUp = () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup',   onUp);
      if (points.length < 2) return;
      const t = toolRef.current;
      strokesRef.current = [
        ...strokesRef.current,
        {
          points,
          color:     t !== 'eraser' ? colorRef.current : null,
          size:      t === 'eraser' ? sizeRef.current * 3 : sizeRef.current,
          erase:     t === 'eraser',
          highlight: t === 'highlighter',
        },
      ];
      redoStackRef.current = [];
    };

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup',   onUp);
  }, []);

  const handleUndo = () => {
    if (!strokesRef.current.length) return;
    redoStackRef.current = [...redoStackRef.current, strokesRef.current.at(-1)];
    strokesRef.current   = strokesRef.current.slice(0, -1);
    replayStrokes(canvasRef.current, strokesRef.current);
  };

  const handleRedo = () => {
    if (!redoStackRef.current.length) return;
    strokesRef.current   = [...strokesRef.current, redoStackRef.current.at(-1)];
    redoStackRef.current = redoStackRef.current.slice(0, -1);
    replayStrokes(canvasRef.current, strokesRef.current);
  };

  const handleClearAll = () => {
    redoStackRef.current = [...redoStackRef.current, ...strokesRef.current];
    strokesRef.current   = [];
    const cvs = canvasRef.current;
    if (cvs) cvs.getContext('2d').clearRect(0, 0, cvs.width, cvs.height);
  };

  const handleDiscard = () => {
    strokesRef.current = [];
    redoStackRef.current = [];
    exitDrawMode();
  };

  /* shared save logic — called from toolbar Save button OR auto-save on card click */
  const doSave = useCallback(() => {
    const strokes = strokesRef.current;
    if (!strokes.length) { exitDrawMode(); return; }

    const { canvas: cam, addCard: ac, exitDrawMode: exit } = useCanvasStore.getState();
    const toWorld = (pt) => ({ x: (pt.x - cam.panX) / cam.zoom, y: (pt.y - cam.panY) / cam.zoom });
    const worldStrokes = strokes.map((s) => ({ ...s, points: s.points.map(toWorld) }));

    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const s of worldStrokes)
      for (const p of s.points) {
        if (p.x < minX) minX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.x > maxX) maxX = p.x;
        if (p.y > maxY) maxY = p.y;
      }

    const PAD = 20, DRAGBAR = 28;
    const cardX = minX - PAD;
    const cardY = minY - PAD - DRAGBAR;
    const drawW = Math.max(maxX - minX + PAD * 2, 80);
    const drawH = Math.max(maxY - minY + PAD * 2, 60);
    const bodyOriginY = cardY + DRAGBAR;
    const localStrokes = worldStrokes.map((s) => ({
      ...s,
      points: s.points.map((p) => ({ x: p.x - cardX, y: p.y - bodyOriginY })),
    }));

    ac('draw', cardX, cardY, { strokes: localStrokes, _width: drawW, _height: drawH + DRAGBAR });
    exit();
  }, [exitDrawMode]);

  /* keep saveRef pointing at the latest doSave so handleMouseDown (stable closure) can call it */
  saveRef.current = doSave;
  const handleSave = doSave;

  /* cursor shape per tool */
  const cursor = tool === 'eraser' ? 'cell' : tool === 'highlighter' ? 'crosshair' : 'crosshair';

  return (
    <div className="draw-overlay" onClick={() => setShowPalette(false)}>
      <canvas
        ref={canvasRef}
        className="draw-overlay__canvas"
        style={{ cursor }}
        onMouseDown={handleMouseDown}
      />

      <div className="draw-overlay__hint">
        Draw on the canvas · <kbd>P</kbd> Pen · <kbd>E</kbd> Eraser · <kbd>H</kbd> Highlight · click any card to exit
      </div>

      <button
        className="draw-bar__action draw-bar__action--save draw-save-top"
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => { e.stopPropagation(); handleSave(); }}
        title="Save drawing"
      >
        Save
      </button>

      <div className="draw-bar" onMouseDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}>

        {/* ── Tool buttons ── */}
        <div className="draw-bar__tool-group">
          {/* Pen */}
          <button
            className={`draw-bar__btn ${tool === 'pen' ? 'draw-bar__btn--active' : ''}`}
            onClick={() => { setTool('pen'); setShowPalette(false); }}
            title="Pen (P)"
          >
            {/* Fountain pen / pen nib icon */}
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
              <path d="M15 5l3 3"/>
            </svg>
            <span>Pen</span>
          </button>

          {/* Highlighter */}
          <button
            className={`draw-bar__btn ${tool === 'highlighter' ? 'draw-bar__btn--highlight-active' : ''}`}
            onClick={() => { setTool('highlighter'); setShowPalette(false); }}
            title="Highlighter (H)"
          >
            {/* Marker/highlighter icon */}
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 11l-6 6v3h3l6-6"/>
              <path d="M22 2l-3 3-4.5 4.5-3-3L16 2z"/>
              <path d="M16 5l3 3"/>
            </svg>
            <span>Highlight</span>
          </button>

          {/* Eraser */}
          <button
            className={`draw-bar__btn ${tool === 'eraser' ? 'draw-bar__btn--eraser-active' : ''}`}
            onClick={() => { setTool('eraser'); setShowPalette(false); }}
            title="Eraser (E)"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 20H7L3 16l11-11 6 6-1.5 1.5"/>
              <path d="M6.5 17.5l-4-4"/>
            </svg>
            <span>Eraser</span>
          </button>
        </div>

        <div className="draw-bar__sep" />

        {/* ── Color swatch ── */}
        <div className="draw-bar__color-wrap">
          <button
            className="draw-bar__color-swatch"
            style={{
              background: tool === 'eraser' ? '#e2e8f0' : color,
              border: color === '#ffffff' ? '2px solid #cbd5e1' : '2px solid transparent',
              opacity: tool === 'eraser' ? 0.5 : 1,
            }}
            onClick={(e) => { e.stopPropagation(); if (tool !== 'eraser') setShowPalette((p) => !p); }}
            title={tool === 'eraser' ? 'Color (switch to Pen first)' : 'Choose color'}
            disabled={tool === 'eraser'}
          />

          {showPalette && (
            <div className="draw-bar__palette" onClick={(e) => e.stopPropagation()}>
              <p className="draw-bar__palette-title">Colors</p>
              {[
                { label: 'Neutral',    slice: [0,  6]  },
                { label: 'Red',        slice: [6,  12] },
                { label: 'Orange',     slice: [12, 18] },
                { label: 'Green',      slice: [18, 24] },
                { label: 'Blue',       slice: [24, 30] },
                { label: 'Purple',     slice: [30, 36] },
              ].map(({ label, slice }) => (
                <div key={label} className="draw-bar__palette-family">
                  <span className="draw-bar__palette-family-label">{label}</span>
                  <div className="draw-bar__palette-grid">
                    {COLORS.slice(slice[0], slice[1]).map((c) => (
                      <button
                        key={c}
                        className={`draw-bar__palette-dot ${color === c ? 'draw-bar__palette-dot--active' : ''}`}
                        style={{ background: c }}
                        onClick={() => { setColor(c); setTool('pen'); setShowPalette(false); }}
                        title={c}
                      />
                    ))}
                  </div>
                </div>
              ))}
              <label className="draw-bar__palette-custom">
                <span>Custom color</span>
                <input
                  type="color"
                  value={color}
                  onChange={(e) => { setColor(e.target.value); setTool('pen'); }}
                  onBlur={() => setShowPalette(false)}
                  style={{ width: 0, height: 0, opacity: 0, position: 'absolute' }}
                />
              </label>
            </div>
          )}
        </div>

        {/* ── Size dots ── */}
        <div className="draw-bar__sizes">
          {SIZES.map((s) => (
            <button
              key={s}
              className={`draw-bar__size ${size === s && tool !== 'eraser' ? 'draw-bar__size--active' : ''}`}
              onClick={() => { setSize(s); if (tool === 'eraser') setTool('pen'); }}
              title={`${s === 2 ? 'Thin' : s === 5 ? 'Medium' : 'Thick'} (${s}px)`}
            >
              <span
                className="draw-bar__size-dot"
                style={{
                  width:      s === 2 ? 6  : s === 5 ? 12 : 20,
                  height:     s === 2 ? 6  : s === 5 ? 12 : 20,
                  background: (size === s && tool !== 'eraser') ? color : '#94a3b8',
                }}
              />
            </button>
          ))}
        </div>

        <div className="draw-bar__sep" />

        {/* ── Undo / Redo ── */}
        <button className="draw-bar__icon-btn" onClick={handleUndo} title="Undo (Ctrl+Z)">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/>
          </svg>
        </button>
        <button className="draw-bar__icon-btn" onClick={handleRedo} title="Redo (Ctrl+Y)">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3L21 13"/>
          </svg>
        </button>

        <div className="draw-bar__sep" />

        {/* ── Clear ── */}
        <button className="draw-bar__icon-btn draw-bar__icon-btn--clear" onClick={handleClearAll} title="Clear all">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/>
            <path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/>
          </svg>
          <span>Clear</span>
        </button>

        <div className="draw-bar__sep" />

        {/* ── Discard ── */}
        <button className="draw-bar__action draw-bar__action--discard" onClick={handleDiscard}>
          Discard
        </button>
      </div>
    </div>
  );
}
