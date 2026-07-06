import { useCallback } from 'react';
import useCanvasStore from '../../store/useCanvasStore';

const SIDEBAR_W = 88;
const TOPBAR_H  = 48;
const PAD       = 20;

function toWorld(clientX, clientY, cam) {
  return {
    wx: (clientX - SIDEBAR_W - cam.panX) / cam.zoom,
    wy: (clientY - TOPBAR_H  - cam.panY) / cam.zoom,
  };
}

function updateBBox(id, wx1, wy1, wx2, wy2, extraContent, updateCard) {
  updateCard(id, {
    content: extraContent,
    x: Math.min(wx1, wx2) - PAD,
    y: Math.min(wy1, wy2) - PAD,
    width:  Math.max(Math.abs(wx2 - wx1) + PAD * 2, 60),
    height: Math.max(Math.abs(wy2 - wy1) + PAD * 2, 60),
  });
}

export default function LineShape({ card, isSelected, zoom }) {
  const { updateCard, patchCardLocal, selectCard, deleteCard } = useCanvasStore();
  const c = card.content || {};

  const wx1 = c.wx1 ?? card.x;
  const wy1 = c.wy1 ?? card.y;
  const wx2 = c.wx2 ?? (card.x + 200);
  const wy2 = c.wy2 ?? card.y;
  const wcx = (c.wcx != null) ? c.wcx : null;
  const wcy = (c.wcy != null) ? c.wcy : null;
  const curved = wcx !== null;

  const shapeType = c.shapeType || 'arrow';
  const color     = c.color  || '#1a1a2e';
  const weight    = c.weight || 2.5;
  const label     = c.label  || '';
  const fill      = (!c.fillColor || c.fillColor === 'none') ? 'none' : c.fillColor;
  const hasFill   = ['rect', 'circle', 'triangle'].includes(shapeType);
  const isLineType = !hasFill;

  const mid = { x: (wx1 + wx2) / 2, y: (wy1 + wy2) / 2 };
  const hr  = 6 / zoom;   /* handle radius in world units */

  const markerId  = `arr-${card.id}`;
  const markerIdL = `arrl-${card.id}`;

  /* curved quadratic bezier path */
  const curvePath = curved
    ? `M ${wx1} ${wy1} Q ${wcx} ${wcy} ${wx2} ${wy2}`
    : `M ${wx1} ${wy1} L ${wx2} ${wy2}`;

  /* ── drag endpoint p1(which=1) or p2(which=2) ── */
  const dragEndpoint = useCallback((which, e) => {
    e.stopPropagation(); e.preventDefault();
    selectCard(card.id);

    const onMove = (ev) => {
      const cam = useCanvasStore.getState().canvas;
      const { wx, wy } = toWorld(ev.clientX, ev.clientY, cam);
      const fresh = useCanvasStore.getState().cards[card.id]?.content || {};
      const nwx1 = which === 1 ? wx : (fresh.wx1 ?? card.x);
      const nwy1 = which === 1 ? wy : (fresh.wy1 ?? card.y);
      const nwx2 = which === 2 ? wx : (fresh.wx2 ?? card.x + 200);
      const nwy2 = which === 2 ? wy : (fresh.wy2 ?? card.y);
      const newContent = { ...fresh, wx1: nwx1, wy1: nwy1, wx2: nwx2, wy2: nwy2 };
      patchCardLocal(card.id, {
        content: newContent,
        x: Math.min(nwx1, nwx2) - PAD,
        y: Math.min(nwy1, nwy2) - PAD,
        width:  Math.max(Math.abs(nwx2 - nwx1) + PAD * 2, 60),
        height: Math.max(Math.abs(nwy2 - nwy1) + PAD * 2, 60),
      });
    };

    const onUp = () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      const s = useCanvasStore.getState().cards[card.id];
      if (s) updateCard(card.id, { content: s.content, x: s.x, y: s.y, width: s.width, height: s.height });
    };

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }, [card.id, selectCard, patchCardLocal, updateCard]);

  /* ── drag curve control point ── */
  const dragCurve = useCallback((e) => {
    e.stopPropagation(); e.preventDefault();

    const onMove = (ev) => {
      const cam = useCanvasStore.getState().canvas;
      const { wx, wy } = toWorld(ev.clientX, ev.clientY, cam);
      const fresh = useCanvasStore.getState().cards[card.id]?.content || {};
      patchCardLocal(card.id, { content: { ...fresh, wcx: wx, wcy: wy } });
    };

    const onUp = () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      const s = useCanvasStore.getState().cards[card.id];
      if (s) updateCard(card.id, { content: s.content });
    };

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }, [card.id, patchCardLocal, updateCard]);

  /* ── click centre handle to start curving ── */
  const initCurve = useCallback((e) => {
    e.stopPropagation(); e.preventDefault();
    if (curved) return;
    const fresh = useCanvasStore.getState().cards[card.id]?.content || {};
    const mx = ((fresh.wx1 ?? wx1) + (fresh.wx2 ?? wx2)) / 2;
    const my = ((fresh.wy1 ?? wy1) + (fresh.wy2 ?? wy2)) / 2;
    patchCardLocal(card.id, { content: { ...fresh, wcx: mx, wcy: my - 40 / zoom } });
    dragCurve(e);
  }, [card.id, curved, wx1, wy1, wx2, wy2, zoom, patchCardLocal, dragCurve]);

  /* ── double-click curve handle to straighten ── */
  const revertStraight = useCallback((e) => {
    e.stopPropagation(); e.preventDefault();
    const fresh = useCanvasStore.getState().cards[card.id]?.content || {};
    updateCard(card.id, { content: { ...fresh, wcx: null, wcy: null } });
  }, [card.id, updateCard]);

  /* ── drag entire line to move it ── */
  const dragLine = useCallback((e) => {
    e.stopPropagation();
    selectCard(card.id, e.metaKey || e.ctrlKey);

    const cam0 = useCanvasStore.getState().canvas;
    const orig = toWorld(e.clientX, e.clientY, cam0);
    const fresh0 = useCanvasStore.getState().cards[card.id]?.content || {};

    const init = {
      wx1: fresh0.wx1 ?? wx1, wy1: fresh0.wy1 ?? wy1,
      wx2: fresh0.wx2 ?? wx2, wy2: fresh0.wy2 ?? wy2,
      wcx: fresh0.wcx ?? null, wcy: fresh0.wcy ?? null,
    };

    const onMove = (ev) => {
      const cam = useCanvasStore.getState().canvas;
      const cur = toWorld(ev.clientX, ev.clientY, cam);
      const dx = cur.wx - orig.wx;
      const dy = cur.wy - orig.wy;
      const nwx1 = init.wx1 + dx, nwy1 = init.wy1 + dy;
      const nwx2 = init.wx2 + dx, nwy2 = init.wy2 + dy;
      const fresh = useCanvasStore.getState().cards[card.id]?.content || {};
      const newContent = { ...fresh, wx1: nwx1, wy1: nwy1, wx2: nwx2, wy2: nwy2 };
      if (init.wcx !== null) { newContent.wcx = init.wcx + dx; newContent.wcy = init.wcy + dy; }
      patchCardLocal(card.id, {
        content: newContent,
        x: Math.min(nwx1, nwx2) - PAD,
        y: Math.min(nwy1, nwy2) - PAD,
        width:  Math.max(Math.abs(nwx2 - nwx1) + PAD * 2, 60),
        height: Math.max(Math.abs(nwy2 - nwy1) + PAD * 2, 60),
      });
    };

    const onUp = () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      const s = useCanvasStore.getState().cards[card.id];
      if (s) updateCard(card.id, { content: s.content, x: s.x, y: s.y, width: s.width, height: s.height });
    };

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }, [card.id, wx1, wy1, wx2, wy2, selectCard, patchCardLocal, updateCard]);

  /* backward-compat: support both old shapeType and new startArrow/endArrow */
  const endArrow   = c.endArrow   ?? (shapeType === 'arrow' || shapeType === 'arrow-both' ? 'arrow' : 'none');
  const startArrow = c.startArrow ?? (shapeType === 'arrow-both' ? 'arrow' : 'none');
  const dashed     = c.dashed ? `${8 / zoom} ${4 / zoom}` : undefined;
  const mEnd   = endArrow   === 'arrow' ? `url(#${markerId})`  : undefined;
  const mStart = startArrow === 'arrow' ? `url(#${markerIdL})` : undefined;

  /* shape bounding box */
  const bx = Math.min(wx1, wx2), by = Math.min(wy1, wy2);
  const bw = Math.abs(wx2 - wx1), bh = Math.abs(wy2 - wy1);

  return (
    <g style={{ pointerEvents: 'all' }}>
      <defs>
        <marker id={markerId} markerWidth="8" markerHeight="8" refX="7" refY="3"
          orient="auto" markerUnits="strokeWidth">
          <path d="M0,0 L0,6 L8,3 z" fill={color} />
        </marker>
        <marker id={markerIdL} markerWidth="8" markerHeight="8" refX="1" refY="3"
          orient="auto-start-reverse" markerUnits="strokeWidth">
          <path d="M0,0 L0,6 L8,3 z" fill={color} />
        </marker>
      </defs>

      {/* ── Transparent wide hit area (click/move) ── */}
      {isLineType ? (
        <path d={curvePath} stroke="transparent" fill="none"
          strokeWidth={Math.max(weight + 14, 18) / zoom}
          style={{ cursor: 'move' }}
          onMouseDown={dragLine}
          onClick={(e) => { e.stopPropagation(); selectCard(card.id, e.metaKey || e.ctrlKey); }}
        />
      ) : (
        <rect x={bx} y={by} width={bw} height={bh}
          fill="transparent" stroke="transparent"
          strokeWidth={Math.max(weight + 14, 18) / zoom}
          style={{ cursor: 'move' }}
          onMouseDown={dragLine}
          onClick={(e) => { e.stopPropagation(); selectCard(card.id, e.metaKey || e.ctrlKey); }}
        />
      )}

      {/* ── The visible shape ── */}
      {isLineType && (
        <path d={curvePath} stroke={color} strokeWidth={weight} fill="none"
          strokeLinecap="round" markerEnd={mEnd} markerStart={mStart}
          strokeDasharray={dashed}
          style={{ pointerEvents: 'none' }}
        />
      )}
      {shapeType === 'rect' && (
        <rect x={bx + 1} y={by + 1} width={Math.max(bw - 2, 2)} height={Math.max(bh - 2, 2)}
          stroke={color} strokeWidth={weight} fill={fill} rx={4}
          style={{ pointerEvents: 'none' }} />
      )}
      {shapeType === 'circle' && (
        <ellipse cx={bx + bw / 2} cy={by + bh / 2}
          rx={Math.max(bw / 2 - 1, 1)} ry={Math.max(bh / 2 - 1, 1)}
          stroke={color} strokeWidth={weight} fill={fill}
          style={{ pointerEvents: 'none' }} />
      )}
      {shapeType === 'triangle' && (
        <polygon
          points={`${bx + bw / 2},${by + 1} ${bx + bw - 1},${by + bh - 1} ${bx + 1},${by + bh - 1}`}
          stroke={color} strokeWidth={weight} fill={fill}
          style={{ pointerEvents: 'none' }} />
      )}

      {/* ── Label pill badge ── */}
      {label && (() => {
        const fs    = 12 / zoom;
        const approxW = label.length * 6.5 / zoom + 16 / zoom;
        const ph    = 18 / zoom;
        const lx    = mid.x;
        const ly    = mid.y - 18 / zoom;
        return (
          <g style={{ pointerEvents: 'none' }}>
            <rect x={lx - approxW / 2} y={ly - ph / 2}
              width={approxW} height={ph} rx={5 / zoom}
              fill="#1e1e2e" opacity={0.85} />
            <text x={lx} y={ly}
              textAnchor="middle" dominantBaseline="middle"
              fill="#fff" fontSize={fs}
              fontFamily="system-ui, -apple-system, sans-serif"
              style={{ userSelect: 'none' }}>
              {label}
            </text>
          </g>
        );
      })()}

      {/* ── Selection handles ── */}
      {isSelected && isLineType && (
        <>
          {/* p1 */}
          <circle cx={wx1} cy={wy1} r={hr}
            fill="#fff" stroke="#3b82f6" strokeWidth={1.5 / zoom}
            style={{ cursor: 'grab', pointerEvents: 'all' }}
            onMouseDown={(e) => dragEndpoint(1, e)} />
          {/* p2 */}
          <circle cx={wx2} cy={wy2} r={hr}
            fill="#fff" stroke="#3b82f6" strokeWidth={1.5 / zoom}
            style={{ cursor: 'grab', pointerEvents: 'all' }}
            onMouseDown={(e) => dragEndpoint(2, e)} />

          {/* Centre handle — drag to curve, double-click to straighten */}
          {!curved ? (
            <circle cx={mid.x} cy={mid.y} r={hr * 0.72}
              fill="#fff" stroke="#6366f1" strokeWidth={1.5 / zoom}
              style={{ cursor: 'grab', pointerEvents: 'all' }}
              title="Drag to curve · Double-click to reset"
              onMouseDown={initCurve}
            />
          ) : (
            <>
              <line x1={wx1} y1={wy1} x2={wcx} y2={wcy}
                stroke="#6366f1" strokeWidth={1 / zoom} strokeDasharray={`${4 / zoom} ${3 / zoom}`}
                opacity={0.55} style={{ pointerEvents: 'none' }} />
              <line x1={wx2} y1={wy2} x2={wcx} y2={wcy}
                stroke="#6366f1" strokeWidth={1 / zoom} strokeDasharray={`${4 / zoom} ${3 / zoom}`}
                opacity={0.55} style={{ pointerEvents: 'none' }} />
              <circle cx={wcx} cy={wcy} r={hr * 0.72}
                fill="#6366f1" stroke="#fff" strokeWidth={1.5 / zoom}
                style={{ cursor: 'grab', pointerEvents: 'all' }}
                onMouseDown={dragCurve}
                onDoubleClick={revertStraight} />
            </>
          )}

          {/* ── Delete button (× near p2) ── */}
          <g
            transform={`translate(${wx2 + 14 / zoom}, ${wy2 - 14 / zoom})`}
            style={{ cursor: 'pointer', pointerEvents: 'all' }}
            onClick={(e) => { e.stopPropagation(); deleteCard(card.id); }}
          >
            <circle r={8 / zoom} fill="#ef4444" />
            <line
              x1={-3 / zoom} y1={-3 / zoom} x2={3 / zoom} y2={3 / zoom}
              stroke="#fff" strokeWidth={1.5 / zoom} strokeLinecap="round"
              style={{ pointerEvents: 'none' }} />
            <line
              x1={3 / zoom} y1={-3 / zoom} x2={-3 / zoom} y2={3 / zoom}
              stroke="#fff" strokeWidth={1.5 / zoom} strokeLinecap="round"
              style={{ pointerEvents: 'none' }} />
          </g>
        </>
      )}
    </g>
  );
}
