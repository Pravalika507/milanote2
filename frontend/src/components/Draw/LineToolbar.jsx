import { useState, useRef, useEffect } from 'react';
import useCanvasStore from '../../store/useCanvasStore';

const SIDEBAR_W = 88;
const TOPBAR_H  = 48;

const SHAPES  = ['line','arrow','arrow-both','rect','circle','triangle'];
const LABELS  = { line:'—', arrow:'→', 'arrow-both':'↔', rect:'□', circle:'○', triangle:'△' };
const COLORS  = ['#1a1a2e','#e63946','#f4a261','#2a9d8f','#3b82f6','#8b5cf6','#ffffff'];
const WEIGHTS = [1.5, 2.5, 5];
const FILLS   = ['none','#fef3c7','#dbeafe','#dcfce7','#fce7f3','#ede9fe'];

export default function LineToolbar({ card, canvas }) {
  const { updateCard, deleteCard } = useCanvasStore();
  const c = card.content || {};
  const [editLabel, setEditLabel] = useState(false);
  const labelRef = useRef(null);

  const shapeType = c.shapeType || 'arrow';
  const color     = c.color     || '#1a1a2e';
  const weight    = c.weight    || 2.5;
  const fill      = c.fillColor || 'none';
  const label     = c.label     || '';
  const hasFill   = ['rect','circle','triangle'].includes(shapeType);

  const save = (patch) => updateCard(card.id, { content: { ...c, ...patch } });

  /* position toolbar centred above the line's bounding top */
  const wx1 = c.wx1 ?? card.x;
  const wy1 = c.wy1 ?? card.y;
  const wx2 = c.wx2 ?? (card.x + 200);
  const wy2 = c.wy2 ?? card.y;
  const midWX  = (wx1 + wx2) / 2;
  const topWY  = Math.min(wy1, wy2);
  const screenX = midWX  * canvas.zoom + canvas.panX + SIDEBAR_W;
  const screenY = topWY  * canvas.zoom + canvas.panY + TOPBAR_H - 56;

  useEffect(() => {
    if (editLabel && labelRef.current) labelRef.current.focus();
  }, [editLabel]);

  return (
    <div
      className="line-float-bar"
      style={{ left: screenX, top: Math.max(screenY, TOPBAR_H + 8) }}
      onMouseDown={(e) => e.stopPropagation()}
    >
      {/* shape type */}
      {SHAPES.map((s) => (
        <button
          key={s}
          className={`lf-btn lf-shape ${shapeType === s ? 'lf-active' : ''}`}
          onClick={() => save({ shapeType: s })}
          title={s}
        >{LABELS[s]}</button>
      ))}

      <div className="lf-sep" />

      {/* stroke color */}
      {COLORS.map((col) => (
        <button
          key={col}
          className={`lf-dot ${color === col ? 'lf-dot--on' : ''}`}
          style={{ background: col, border: col === '#ffffff' ? '1.5px solid #aaa' : 'none' }}
          onClick={() => save({ color: col })}
          title={col}
        />
      ))}

      <div className="lf-sep" />

      {/* weight */}
      {WEIGHTS.map((w) => (
        <button
          key={w}
          className={`lf-btn ${weight === w ? 'lf-active' : ''}`}
          onClick={() => save({ weight: w })}
          title={`${w}px`}
        >
          <span style={{ width: 18, height: w, background: 'currentColor', borderRadius: 2, display: 'block' }} />
        </button>
      ))}

      {/* fill — only for closed shapes */}
      {hasFill && (
        <>
          <div className="lf-sep" />
          <span className="lf-label">Fill</span>
          {FILLS.map((f) => (
            <button
              key={f}
              className={`lf-dot ${fill === f ? 'lf-dot--on' : ''}`}
              style={{
                background: f === 'none' ? 'transparent' : f,
                border: fill === f ? '2px solid #fff' : '1.5px solid #555',
              }}
              onClick={() => save({ fillColor: f })}
              title={f === 'none' ? 'No fill' : f}
            >
              {f === 'none' && <span style={{ fontSize: 10, color: '#aaa' }}>∅</span>}
            </button>
          ))}
        </>
      )}

      <div className="lf-sep" />

      {/* label */}
      {editLabel ? (
        <input
          ref={labelRef}
          className="lf-label-input"
          value={label}
          placeholder="Add label…"
          onChange={(e) => save({ label: e.target.value })}
          onBlur={() => setEditLabel(false)}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === 'Escape') setEditLabel(false); }}
        />
      ) : (
        <button className={`lf-btn ${label ? 'lf-active' : ''}`} onClick={() => setEditLabel(true)} title="Add label">
          {label || 'A'}
        </button>
      )}

      <div className="lf-sep" />

      <button className="lf-btn lf-del" onClick={() => deleteCard(card.id)} title="Delete line">✕</button>
    </div>
  );
}
