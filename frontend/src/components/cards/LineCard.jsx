import useCanvasStore from '../../store/useCanvasStore';
import CardShell from './CardShell';

const SHAPES  = ['line','arrow','arrow-both','rect','circle','triangle'];
const SHAPE_LABELS = { line:'—', arrow:'→', 'arrow-both':'↔', rect:'□', circle:'○', triangle:'△' };
const COLORS  = ['#1a1a2e','#e63946','#f4a261','#2a9d8f','#3b82f6','#8b5cf6','#ffffff'];
const WEIGHTS = [1.5, 2.5, 5];
const FILLS   = ['none','#fef3c7','#dbeafe','#dcfce7','#fce7f3','#ede9fe'];

export default function LineCard({ card, isSelected, zoom }) {
  const { updateCard } = useCanvasStore();
  const c = card.content || {};

  const shapeType = c.shapeType || 'arrow';
  const color     = c.color     || '#1a1a2e';
  const weight    = c.weight    || 2.5;
  const fill      = c.fillColor === 'none' || !c.fillColor ? 'none' : c.fillColor;

  /* SVG fills card body (height = card.height - 28px dragbar) */
  const W = card.width  || 200;
  const H = (card.height || 120) - 28;
  const x1 = c.x1 ?? 12;
  const y1 = c.y1 ?? H / 2;
  const x2 = c.x2 ?? W - 12;
  const y2 = c.y2 ?? H / 2;

  const save = (patch) =>
    updateCard(card.id, { content: { ...c, ...patch } });

  const markerId  = `arr-${card.id}`;
  const markerIdL = `arrl-${card.id}`;
  const hasFill   = ['rect','circle','triangle'].includes(shapeType);

  return (
    <CardShell card={card} isSelected={isSelected} zoom={zoom} noPad>
      {/*
        Single container — SVG fills it absolutely,
        toolbar overlays at top when selected.
        This keeps shape coordinates stable regardless of toolbar visibility.
      */}
      <div style={{ flex: 1, position: 'relative', minHeight: 0, overflow: 'visible' }}>

        {/* ── SVG — always visible, always same coordinate space ── */}
        <svg
          width="100%" height="100%"
          xmlns="http://www.w3.org/2000/svg"
          style={{ position: 'absolute', inset: 0, display: 'block', overflow: 'visible' }}
        >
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

          {shapeType === 'line' && (
            <line x1={x1} y1={y1} x2={x2} y2={y2}
              stroke={color} strokeWidth={weight} strokeLinecap="round" />
          )}
          {shapeType === 'arrow' && (
            <line x1={x1} y1={y1} x2={x2} y2={y2}
              stroke={color} strokeWidth={weight} strokeLinecap="round"
              markerEnd={`url(#${markerId})`} />
          )}
          {shapeType === 'arrow-both' && (
            <line x1={x1} y1={y1} x2={x2} y2={y2}
              stroke={color} strokeWidth={weight} strokeLinecap="round"
              markerEnd={`url(#${markerId})`} markerStart={`url(#${markerIdL})`} />
          )}
          {shapeType === 'rect' && (
            <rect
              x={Math.min(x1,x2)+1} y={Math.min(y1,y2)+1}
              width={Math.max(Math.abs(x2-x1)-2, 2)} height={Math.max(Math.abs(y2-y1)-2, 2)}
              stroke={color} strokeWidth={weight} fill={fill} rx={4} />
          )}
          {shapeType === 'circle' && (
            <ellipse
              cx={(x1+x2)/2} cy={(y1+y2)/2}
              rx={Math.max(Math.abs(x2-x1)/2-1, 1)} ry={Math.max(Math.abs(y2-y1)/2-1, 1)}
              stroke={color} strokeWidth={weight} fill={fill} />
          )}
          {shapeType === 'triangle' && (() => {
            const lx = Math.min(x1,x2), rx = Math.max(x1,x2);
            const ty = Math.min(y1,y2), by = Math.max(y1,y2);
            return (
              <polygon
                points={`${(lx+rx)/2},${ty+1} ${rx-1},${by-1} ${lx+1},${by-1}`}
                stroke={color} strokeWidth={weight} fill={fill} />
            );
          })()}
        </svg>

        {/* ── Edit toolbar — overlays SVG only when selected ── */}
        {isSelected && (
          <div className="line-toolbar" style={{ position: 'relative', zIndex: 5 }}
            onMouseDown={(e) => e.stopPropagation()}>

            {SHAPES.map((s) => (
              <button
                key={s}
                className={`line-tb-dir ${shapeType === s ? 'line-tb-dir--active' : ''}`}
                onClick={() => save({ shapeType: s })}
                title={s}
              >{SHAPE_LABELS[s]}</button>
            ))}

            <div className="line-tb-sep" />

            {COLORS.map((col) => (
              <button
                key={col}
                className={`line-tb-color ${color === col ? 'line-tb-color--active' : ''}`}
                style={{ background: col, border: col === '#ffffff' ? '1.5px solid #ccc' : 'none' }}
                onClick={() => save({ color: col })}
                title={col}
              />
            ))}

            <div className="line-tb-sep" />

            {WEIGHTS.map((w) => (
              <button
                key={w}
                className={`line-tb-weight ${weight === w ? 'line-tb-weight--active' : ''}`}
                onClick={() => save({ weight: w })}
                title={`${w}px`}
              >
                <span style={{ height: w, width: 20, background: 'currentColor', borderRadius: 2, display: 'block' }} />
              </button>
            ))}

            {hasFill && (
              <>
                <div className="line-tb-sep" />
                {FILLS.map((f) => (
                  <button
                    key={f}
                    className={`line-tb-color ${fill === f ? 'line-tb-color--active' : ''}`}
                    style={{
                      background: f === 'none' ? 'transparent' : f,
                      border: f === 'none' ? '1.5px solid #ccc' : fill === f ? '2px solid #6366f1' : '1.5px solid #ccc',
                    }}
                    onClick={() => save({ fillColor: f })}
                    title={f === 'none' ? 'No fill' : f}
                  >
                    {f === 'none' && <span style={{ fontSize: 9, color: '#aaa', lineHeight: 1 }}>∅</span>}
                  </button>
                ))}
              </>
            )}
          </div>
        )}
      </div>
    </CardShell>
  );
}
