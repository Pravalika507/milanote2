import { useRef, useState, useCallback, useEffect } from 'react';
import useCanvasStore from '../../store/useCanvasStore';
import './ShapeOverlay.css';

const SIDEBAR_W = 88;
const TOPBAR_H  = 48;

const SHAPES = [
  { id: 'line',       label: '—', title: 'Line' },
  { id: 'arrow',      label: '→', title: 'Arrow' },
  { id: 'arrow-both', label: '↔', title: 'Double Arrow' },
  { id: 'rect',       label: '□', title: 'Rectangle' },
  { id: 'circle',     label: '○', title: 'Circle' },
  { id: 'triangle',   label: '△', title: 'Triangle' },
];

const COLORS  = ['#1a1a2e','#e63946','#f4a261','#2a9d8f','#3b82f6','#8b5cf6','#ffffff'];
const WEIGHTS = [1.5, 2.5, 5];
const FILL_COLORS = ['none','#fef3c7','#dbeafe','#dcfce7','#fce7f3','#ede9fe'];

/* ── live preview during drag ── */
function ShapePreview({ shape, x1, y1, x2, y2, color, weight, fillColor }) {
  const w    = Math.abs(x2 - x1) || 1;
  const h    = Math.abs(y2 - y1) || 1;
  const left = Math.min(x1, x2);
  const top  = Math.min(y1, y2);
  const lx1  = x1 < x2 ? 0 : w;
  const ly1  = y1 < y2 ? 0 : h;
  const lx2  = x1 < x2 ? w : 0;
  const ly2  = y1 < y2 ? h : 0;
  const fill = fillColor === 'none' ? 'none' : fillColor;

  return (
    <svg
      style={{
        position: 'fixed', left, top, width: w, height: h,
        pointerEvents: 'none', overflow: 'visible', zIndex: 9999,
      }}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <marker id="so-arr"  markerWidth="8" markerHeight="8" refX="7" refY="3"
          orient="auto" markerUnits="strokeWidth">
          <path d="M0,0 L0,6 L8,3 z" fill={color} />
        </marker>
        <marker id="so-arrl" markerWidth="8" markerHeight="8" refX="1" refY="3"
          orient="auto-start-reverse" markerUnits="strokeWidth">
          <path d="M0,0 L0,6 L8,3 z" fill={color} />
        </marker>
      </defs>

      {shape === 'line' && (
        <line x1={lx1} y1={ly1} x2={lx2} y2={ly2}
          stroke={color} strokeWidth={weight} strokeLinecap="round" />
      )}
      {shape === 'arrow' && (
        <line x1={lx1} y1={ly1} x2={lx2} y2={ly2}
          stroke={color} strokeWidth={weight} strokeLinecap="round"
          markerEnd="url(#so-arr)" />
      )}
      {shape === 'arrow-both' && (
        <line x1={lx1} y1={ly1} x2={lx2} y2={ly2}
          stroke={color} strokeWidth={weight} strokeLinecap="round"
          markerEnd="url(#so-arr)" markerStart="url(#so-arrl)" />
      )}
      {shape === 'rect' && (
        <rect x={1} y={1} width={Math.max(w - 2, 1)} height={Math.max(h - 2, 1)}
          stroke={color} strokeWidth={weight} fill={fill} rx={4} />
      )}
      {shape === 'circle' && (
        <ellipse cx={w / 2} cy={h / 2}
          rx={Math.max(w / 2 - 1, 1)} ry={Math.max(h / 2 - 1, 1)}
          stroke={color} strokeWidth={weight} fill={fill} />
      )}
      {shape === 'triangle' && (
        <polygon points={`${w / 2},1 ${w - 1},${h - 1} 1,${h - 1}`}
          stroke={color} strokeWidth={weight} fill={fill} />
      )}
    </svg>
  );
}

export default function ShapeOverlay() {
  const { exitLineMode, addCard, canvas: cam } = useCanvasStore();

  const [shape,     setShape]     = useState('arrow');
  const [color,     setColor]     = useState('#1a1a2e');
  const [weight,    setWeight]    = useState(2.5);
  const [fillColor, setFillColor] = useState('none');
  const [preview,   setPreview]   = useState(null);

  const dragging = useRef(false);
  const start    = useRef({ x: 0, y: 0 });

  /* ── synchronous ref updates (no useEffect delay) ── */
  const shapeRef  = useRef(shape);
  const colorRef  = useRef(color);
  const weightRef = useRef(weight);
  const fillRef   = useRef(fillColor);
  const camRef    = useRef(cam);

  shapeRef.current  = shape;
  colorRef.current  = color;
  weightRef.current = weight;
  fillRef.current   = fillColor;
  camRef.current    = cam;

  const onMouseDown = useCallback((e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    dragging.current = true;
    start.current = { x: e.clientX, y: e.clientY };
    setPreview({ x1: e.clientX, y1: e.clientY, x2: e.clientX, y2: e.clientY });

    const onMove = (ev) => {
      if (!dragging.current) return;
      let ex = ev.clientX, ey = ev.clientY;
      if (ev.shiftKey) {
        /* snap to 45° increments */
        const dx = ex - start.current.x;
        const dy = ey - start.current.y;
        const angle = Math.atan2(dy, dx);
        const snap  = Math.round(angle / (Math.PI / 4)) * (Math.PI / 4);
        const dist  = Math.hypot(dx, dy);
        ex = start.current.x + Math.cos(snap) * dist;
        ey = start.current.y + Math.sin(snap) * dist;
      }
      setPreview({ x1: start.current.x, y1: start.current.y, x2: ex, y2: ey });
    };

    const onUp = (ev) => {
      dragging.current = false;
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup',   onUp);
      setPreview(null);

      const x1s = start.current.x;
      const y1s = start.current.y;
      let x2s = ev.clientX;
      let y2s = ev.clientY;
      if (ev.shiftKey) {
        const dx = x2s - x1s, dy = y2s - y1s;
        const snap = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
        const dist = Math.hypot(dx, dy);
        x2s = x1s + Math.cos(snap) * dist;
        y2s = y1s + Math.sin(snap) * dist;
      }
      if (Math.hypot(x2s - x1s, y2s - y1s) < 8) return;

      const cam = camRef.current;
      const toW = (sx, sy) => ({
        wx: (sx - SIDEBAR_W - cam.panX) / cam.zoom,
        wy: (sy - TOPBAR_H  - cam.panY) / cam.zoom,
      });

      const w1 = toW(x1s, y1s);
      const w2 = toW(x2s, y2s);

      const PAD  = 20;
      const minX = Math.min(w1.wx, w2.wx) - PAD;
      const minY = Math.min(w1.wy, w2.wy) - PAD;
      const cardW = Math.abs(w2.wx - w1.wx) + PAD * 2;
      const cardH = Math.abs(w2.wy - w1.wy) + PAD * 2;

      const st = shapeRef.current;
      const isShape = ['rect', 'circle', 'triangle'].includes(st);
      addCard('line', minX, minY, {
        shapeType:  isShape ? st : 'line',
        startArrow: st === 'arrow-both' ? 'arrow' : 'none',
        endArrow:   (st === 'arrow' || st === 'arrow-both') ? 'arrow' : 'none',
        wx1: w1.wx, wy1: w1.wy,
        wx2: w2.wx, wy2: w2.wy,
        color:     colorRef.current,
        weight:    weightRef.current,
        fillColor: fillRef.current,
        dashed: false,
        wcx: null, wcy: null,
        label: '',
        _width:  Math.max(cardW, 60),
        _height: Math.max(cardH, 60),
      });

      exitLineMode();
    };

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup',   onUp);
  }, [addCard, exitLineMode]);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') exitLineMode(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [exitLineMode]);

  const hasFill = ['rect', 'circle', 'triangle'].includes(shape);

  return (
    <div className="shape-overlay" onMouseDown={onMouseDown}>

      {/* ── Toolbar ── */}
      <div className="shape-bar" onMouseDown={(e) => e.stopPropagation()}>

        <div className="shape-bar__group">
          {SHAPES.map((s) => (
            <button
              key={s.id}
              className={`shape-bar__shape${shape === s.id ? ' shape-bar__shape--active' : ''}`}
              onClick={() => setShape(s.id)}
              title={s.title}
            >
              {s.label}
            </button>
          ))}
        </div>

        <div className="shape-bar__sep" />

        {COLORS.map((c) => (
          <button
            key={c}
            className={`shape-bar__color${color === c ? ' shape-bar__color--active' : ''}`}
            style={{ background: c, border: c === '#ffffff' ? '1.5px solid #555' : 'none' }}
            onClick={() => setColor(c)}
            title={`Stroke: ${c}`}
          />
        ))}

        <div className="shape-bar__sep" />

        {WEIGHTS.map((w) => (
          <button
            key={w}
            className={`shape-bar__weight${weight === w ? ' shape-bar__weight--active' : ''}`}
            onClick={() => setWeight(w)}
            title={`${w}px`}
          >
            <span style={{ width: 18, height: w, background: 'currentColor', borderRadius: 2, display: 'block' }} />
          </button>
        ))}

        {hasFill && (
          <>
            <div className="shape-bar__sep" />
            <span className="shape-bar__label">Fill</span>
            {FILL_COLORS.map((f) => (
              <button
                key={f}
                className={`shape-bar__color${fillColor === f ? ' shape-bar__color--active' : ''}`}
                style={{
                  background: f === 'none' ? 'transparent' : f,
                  border: fillColor === f ? '2px solid #fff' : '1.5px solid #555',
                }}
                onClick={() => setFillColor(f)}
                title={f === 'none' ? 'No fill' : f}
              >
                {f === 'none' && <span style={{ fontSize: 10, color: '#aaa' }}>∅</span>}
              </button>
            ))}
          </>
        )}

        <div className="shape-bar__sep" />
        <button className="shape-bar__cancel" onClick={exitLineMode}>✕ Cancel</button>
      </div>

      {/* ── Hint ── */}
      <div className="shape-overlay__hint">
        Click and drag to draw · <kbd>Esc</kbd> to cancel
      </div>

      {/* ── Live preview ── */}
      {preview && (
        <ShapePreview
          shape={shape}
          x1={preview.x1} y1={preview.y1}
          x2={preview.x2} y2={preview.y2}
          color={color}
          weight={weight}
          fillColor={fillColor}
        />
      )}
    </div>
  );
}
