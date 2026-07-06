import { useEffect, useRef, useState } from 'react';
import {
  FiFileText, FiLink, FiCheckSquare, FiGrid,
  FiImage, FiRotateCcw, FiMousePointer,
} from 'react-icons/fi';
import useCanvasStore from '../../store/useCanvasStore';
import './ContextMenu.css';

/* Pattern thumbnails shown at the top of the BG panel */
const BG_PATTERNS = [
  {
    type: 'white',
    label: 'White',
    style: { background: '#ffffff', border: '1.5px solid #e0e0ea' },
  },
  {
    type: 'dots',
    label: 'Dots',
    style: {
      background: '#f4f4f6',
      backgroundImage: 'radial-gradient(circle, #b0b0bb 1.5px, transparent 1.5px)',
      backgroundSize: '8px 8px',
    },
  },
  {
    type: 'grid',
    label: 'Grid',
    style: {
      background: '#f4f4f6',
      backgroundImage:
        'linear-gradient(rgba(0,0,0,0.10) 1px, transparent 1px),' +
        'linear-gradient(90deg, rgba(0,0,0,0.10) 1px, transparent 1px)',
      backgroundSize: '8px 8px',
    },
  },
];

/* 36 background colors in 6 rows */
const BG_COLORS = [
  /* Whites / grays */
  '#ffffff', '#fafafa', '#f5f5f5', '#ebebeb', '#e0e0e0', '#d4d4d4',
  /* Blues / indigo */
  '#eff6ff', '#dbeafe', '#bfdbfe', '#e0e7ff', '#c7d2fe', '#ede9fe',
  /* Greens / teal */
  '#f0fdf4', '#dcfce7', '#bbf7d0', '#d1fae5', '#a7f3d0', '#ccfbf1',
  /* Pinks / rose */
  '#fdf2f8', '#fce7f3', '#fbcfe8', '#fff1f2', '#ffe4e6', '#fecdd3',
  /* Yellows / amber */
  '#fefce8', '#fef9c3', '#fef08a', '#fffbeb', '#fef3c7', '#fde68a',
  /* Dark / rich */
  '#1e293b', '#0f172a', '#1a1a2e', '#1e1b4b', '#14532d', '#451a03',
];

export default function ContextMenu({ screenX, screenY, canvasX, canvasY, onClose }) {
  const { addCard, undo, selectAll, setCanvasBg, canvasBg } = useCanvasStore();
  const [showBg, setShowBg] = useState(false);
  const colorRef = useRef(null);
  const menuRef  = useRef(null);

  /* close on outside click or Escape */
  useEffect(() => {
    const handleKey   = (e) => { if (e.key === 'Escape') onClose(); };
    const handleClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) onClose();
    };
    document.addEventListener('keydown', handleKey);
    document.addEventListener('mousedown', handleClick);
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.removeEventListener('mousedown', handleClick);
    };
  }, [onClose]);

  /* keep menu inside viewport */
  const menuStyle = (() => {
    const mW = 252, mH = 500;
    const left = screenX + mW > window.innerWidth  ? screenX - mW : screenX;
    const top  = screenY + mH > window.innerHeight ? screenY - mH : screenY;
    return { left, top };
  })();

  const run = (fn) => { fn(); onClose(); };

  const ITEMS = [
    { Icon: FiRotateCcw,  label: 'Undo',       shortcut: 'Ctrl Z', action: () => run(undo) },
    { Icon: FiMousePointer, label: 'Select All', shortcut: 'Ctrl A', action: () => run(selectAll) },
    { type: 'sep' },
    { Icon: FiFileText,    label: 'New Note',   action: () => run(() => addCard('note',  canvasX, canvasY)) },
    { Icon: FiLink,        label: 'New Link',   action: () => run(() => addCard('link',  canvasX, canvasY)) },
    { Icon: FiCheckSquare, label: 'New To-do',  action: () => run(() => addCard('todo',  canvasX, canvasY)) },
    { Icon: FiGrid,        label: 'New Board',  action: () => run(() => addCard('board', canvasX, canvasY)) },
    { Icon: FiImage,       label: 'New Image',  action: () => run(() => addCard('image', canvasX, canvasY)) },
    { type: 'sep' },
    { label: 'Change Board Background…', hasArrow: true, action: () => setShowBg((p) => !p) },
  ];

  return (
    <div className="cmenu" style={menuStyle} ref={menuRef}>
      {ITEMS.map((item, i) => {
        if (item.type === 'sep') return <div key={i} className="cmenu__sep" />;
        const { Icon, label, shortcut, action, hasArrow } = item;
        return (
          <button key={label} className="cmenu__item" onClick={action}>
            {Icon && <Icon size={14} className="cmenu__icon" />}
            {!Icon && <span className="cmenu__icon" />}
            <span className="cmenu__label">{label}</span>
            {shortcut  && <span className="cmenu__shortcut">{shortcut}</span>}
            {hasArrow  && <span className="cmenu__arrow">{showBg ? '▼' : '▶'}</span>}
          </button>
        );
      })}

      {showBg && (
        <div className="cmenu__bg-panel">
          {/* Pattern row */}
          <div className="cmenu__bg-label">Pattern</div>
          <div className="cmenu__bg-patterns">
            {BG_PATTERNS.map(({ type, label, style }) => (
              <button
                key={type}
                className={`cmenu__bg-pat ${canvasBg.type === type ? 'cmenu__bg-pat--active' : ''}`}
                style={style}
                title={label}
                onClick={() => setCanvasBg({ type, color: canvasBg.color })}
              >
                <span className="cmenu__bg-pat-label">{label}</span>
              </button>
            ))}
          </div>

          {/* Color grid */}
          <div className="cmenu__bg-label">Color</div>
          <div className="cmenu__bg-colorgrid">
            {BG_COLORS.map((hex) => (
              <button
                key={hex}
                className={`cmenu__bg-dot ${canvasBg.color === hex ? 'cmenu__bg-dot--active' : ''}`}
                style={{ background: hex }}
                title={hex}
                onClick={() => setCanvasBg({ type: canvasBg.type === 'white' ? 'dots' : canvasBg.type, color: hex })}
              />
            ))}
          </div>

          {/* Custom color */}
          <div className="cmenu__bg-custom">
            <span>Custom</span>
            <input
              ref={colorRef}
              type="color"
              className="cmenu__bg-colorinput"
              value={canvasBg.color || '#f4f4f6'}
              onChange={(e) => setCanvasBg({
                type: canvasBg.type === 'white' ? 'dots' : canvasBg.type,
                color: e.target.value,
              })}
            />
          </div>
        </div>
      )}
    </div>
  );
}
