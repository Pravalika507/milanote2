import { useState, useRef, useEffect } from 'react';
import { FiDroplet, FiTag, FiSmile, FiMessageSquare, FiX, FiSend } from 'react-icons/fi';
import Picker from '@emoji-mart/react';
import data from '@emoji-mart/data';
import useCanvasStore from '../../store/useCanvasStore';
import { COLOR_PALETTE, getTextColor } from '../../utils/colors';
import { PRESET_LABELS } from '../cards/cardConstants';
import './ContextPanel.css';

/* ════════════════════════════════════════
   COLOR PICKER
════════════════════════════════════════ */
function BgSwatch({ hex, active, label, onClick }) {
  return (
    <button
      className={`cp-swatch ${active ? 'cp-swatch--active' : ''}`}
      style={{ background: hex || '#ffffff' }}
      title={label}
      onClick={onClick}
      onMouseDown={(e) => e.stopPropagation()}
    >
      {!hex && (
        <svg viewBox="0 0 16 16" width="10" height="10">
          <line x1="1" y1="15" x2="15" y2="1" stroke="#e53e3e" strokeWidth="2.2" strokeLinecap="round"/>
        </svg>
      )}
    </button>
  );
}

function StripSwatch({ hex, active, label, onClick }) {
  return (
    <button
      className={`cp-swatch cp-swatch--strip ${active ? 'cp-swatch--active' : ''}`}
      title={label}
      onClick={onClick}
      onMouseDown={(e) => e.stopPropagation()}
    >
      <span className="cp-strip-top" style={{ background: hex || 'transparent' }}>
        {!hex && (
          <svg viewBox="0 0 16 6" width="10" height="4">
            <line x1="1" y1="5" x2="15" y2="1" stroke="#e53e3e" strokeWidth="2" strokeLinecap="round"/>
          </svg>
        )}
      </span>
      <span className="cp-strip-body" />
    </button>
  );
}

function ColorPanel({ card, onClose }) {
  const { updateCard } = useCanvasStore();
  const [tab, setTab] = useState('bg');
  const customBgRef  = useRef(null);
  const customTopRef = useRef(null);
  const ref = useRef(null);

  const content   = card.content || {};
  const activeBg  = content.color    || null;
  const activeTop = content.topColor || null;

  const setBg  = (hex) => updateCard(card.id, { content: { ...content, color:    hex } });
  const setTop = (hex) => updateCard(card.id, { content: { ...content, topColor: hex } });

  useOutsideClick(ref, onClose);

  return (
    <div className="cp-popup" ref={ref}>
      <div className="cp-header">
        <div className="cp-tabs">
          <button className={`cp-tab ${tab === 'bg'  ? 'cp-tab--active' : ''}`} onClick={() => setTab('bg')}>Background</button>
          <button className={`cp-tab ${tab === 'top' ? 'cp-tab--active' : ''}`} onClick={() => setTab('top')}>Top strip</button>
        </div>
        <button className="cp-close" onClick={onClose}><FiX size={13} /></button>
      </div>

      <div className="cp-grid">
        {tab === 'bg'
          ? <BgSwatch    hex={null} label="No color" active={!activeBg}  onClick={() => setBg(null)}  />
          : <StripSwatch hex={null} label="No strip" active={!activeTop} onClick={() => setTop(null)} />
        }
        {COLOR_PALETTE.map(({ hex, label }) =>
          tab === 'bg'
            ? <BgSwatch    key={hex} hex={hex} label={label} active={activeBg  === hex} onClick={() => setBg(hex)}  />
            : <StripSwatch key={hex} hex={hex} label={label} active={activeTop === hex} onClick={() => setTop(hex)} />
        )}
      </div>

      <button className="cp-custom" onClick={() => (tab === 'bg' ? customBgRef : customTopRef).current?.click()}>
        <span className="cp-custom-wheel">🎨</span> Custom color…
        <input ref={customBgRef}  type="color" style={{ display:'none' }} value={activeBg  || '#ffffff'} onChange={(e) => setBg(e.target.value)}  />
        <input ref={customTopRef} type="color" style={{ display:'none' }} value={activeTop || '#ffffff'} onChange={(e) => setTop(e.target.value)} />
      </button>
    </div>
  );
}

/* ════════════════════════════════════════
   LABELS
════════════════════════════════════════ */
function LabelsPanel({ card, onClose }) {
  const { updateCard } = useCanvasStore();
  const ref = useRef(null);
  const content = card.content || {};
  const active  = content.labels || [];
  const customLabels = content.customLabels || [];
  const [tab, setTab] = useState('basic');
  const [customText, setCustomText] = useState('');
  const [customColor, setCustomColor] = useState('#6366f1');

  useOutsideClick(ref, onClose);

  const toggle = (id) => {
    const next = active.includes(id)
      ? active.filter((l) => l !== id)
      : [...active, id];
    updateCard(card.id, { content: { ...content, labels: next } });
  };

  const addCustomLabel = () => {
    const text = customText.trim();
    if (!text) return;
    const id = `custom-${Date.now().toString(36)}`;
    const label = { id, text, bg: customColor, color: getTextColor(customColor) };
    updateCard(card.id, {
      content: {
        ...content,
        customLabels: [...customLabels, label],
        labels: [...active, id],
      },
    });
    setCustomText('');
  };

  return (
    <div className="cp-popup" ref={ref}>
      <div className="cp-header">
        <div className="cp-tabs">
          <button className={`cp-tab ${tab === 'basic' ? 'cp-tab--active' : ''}`} onClick={() => setTab('basic')}>Basic</button>
          <button className={`cp-tab ${tab === 'custom' ? 'cp-tab--active' : ''}`} onClick={() => setTab('custom')}>Custom</button>
        </div>
        <button className="cp-close" onClick={onClose}><FiX size={13} /></button>
      </div>
      {tab === 'basic' && <div className="lp-list">
        {PRESET_LABELS.map(({ id, text, bg, color }) => (
          <button
            key={id}
            className={`lp-item ${active.includes(id) ? 'lp-item--active' : ''}`}
            onClick={() => toggle(id)}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <span className="lp-chip" style={{ background: bg, color }}>{text}</span>
            <span className="lp-check">{active.includes(id) ? '✓' : ''}</span>
          </button>
        ))}
      </div>}

      {tab === 'custom' && (
        <div className="lp-custom">
          <div className="lp-custom__form">
            <input
              className="lp-custom__input"
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') addCustomLabel(); }}
              placeholder="Label name"
              maxLength={30}
            />
            <label className="lp-custom__color" style={{ background: customColor }} title="Custom label color">
              <input type="color" value={customColor} onChange={(e) => setCustomColor(e.target.value)} />
            </label>
            <button className="lp-custom__add" onClick={addCustomLabel} disabled={!customText.trim()}>Add</button>
          </div>
          <div className="lp-list">
            {customLabels.length === 0 && <p className="lp-custom__empty">No custom labels yet.</p>}
            {customLabels.map(({ id, text, bg, color }) => (
              <button key={id} className={`lp-item ${active.includes(id) ? 'lp-item--active' : ''}`} onClick={() => toggle(id)}>
                <span className="lp-chip" style={{ background: bg, color }}>{text}</span>
                <span className="lp-check">{active.includes(id) ? '✓' : ''}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ════════════════════════════════════════
   REACTIONS  — full emoji-mart picker
════════════════════════════════════════ */
function ReactionsPanel({ card, onClose }) {
  const { updateCard } = useCanvasStore();
  const ref     = useRef(null);
  const content   = card.content || {};
  const reactions = content.reactions || {};

  useOutsideClick(ref, onClose);

  const onEmojiSelect = (emoji) => {
    const key     = emoji.native;
    const current = reactions[key] || 0;
    /* toggle: add count 1 if not present, remove if already reacted */
    const next = { ...reactions, [key]: current > 0 ? 0 : 1 };
    updateCard(card.id, { content: { ...content, reactions: next } });
    onClose();
  };

  return (
    <div className="cp-popup cp-popup--emoji" ref={ref}>
      <Picker
        data={data}
        onEmojiSelect={onEmojiSelect}
        theme="light"
        set="native"
        skinTonePosition="bottom"
        previewPosition="none"
        searchPosition="bottom"
        maxFrequentRows={2}
        perLine={8}
        emojiSize={22}
        emojiButtonSize={32}
      />
    </div>
  );
}

/* ════════════════════════════════════════
   COMMENTS
════════════════════════════════════════ */
function CommentsPanel({ card, onClose }) {
  const { updateCard } = useCanvasStore();
  const ref     = useRef(null);
  const taRef   = useRef(null);
  const content  = card.content || {};
  const comments = content.comments || [];
  const [draft, setDraft] = useState('');

  useOutsideClick(ref, onClose);

  const submit = () => {
    const text = draft.trim();
    if (!text) return;
    const next = [
      ...comments,
      { id: Date.now().toString(36), text, time: new Date().toISOString() },
    ];
    updateCard(card.id, { content: { ...content, comments: next } });
    setDraft('');
    taRef.current?.focus();
  };

  const remove = (id) => {
    updateCard(card.id, { content: { ...content, comments: comments.filter((c) => c.id !== id) } });
  };

  return (
    <div className="cp-popup cp-popup--wide" ref={ref}>
      <div className="cp-header">
        <span className="cp-title">Comments <span className="cm-count">{comments.length}</span></span>
        <button className="cp-close" onClick={onClose}><FiX size={13} /></button>
      </div>

      <div className="cm-list">
        {comments.length === 0 && (
          <p className="cm-empty">No comments yet. Be the first!</p>
        )}
        {comments.map((c) => (
          <div key={c.id} className="cm-item">
            <div className="cm-avatar">{c.text[0]?.toUpperCase() || '?'}</div>
            <div className="cm-body">
              <p className="cm-text">{c.text}</p>
              <span className="cm-time">{new Date(c.time).toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' })}</span>
            </div>
            <button className="cm-del" onClick={() => remove(c.id)} title="Delete"><FiX size={11} /></button>
          </div>
        ))}
      </div>

      <div className="cm-compose">
        <textarea
          ref={taRef}
          className="cm-input"
          placeholder="Write a comment…"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onMouseDown={(e) => e.stopPropagation()}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(); } }}
          rows={2}
        />
        <button className="cm-send" onClick={submit} disabled={!draft.trim()} title="Send (Enter)">
          <FiSend size={14} />
        </button>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════
   SHARED HOOK
════════════════════════════════════════ */
function useOutsideClick(ref, handler) {
  useEffect(() => {
    const fn = (e) => { if (ref.current && !ref.current.contains(e.target)) handler(); };
    document.addEventListener('mousedown', fn);
    return () => document.removeEventListener('mousedown', fn);
  }, [handler]);
}

/* ════════════════════════════════════════
   LINE COLOR PANEL
════════════════════════════════════════ */
function LineColorPanel({ card, onClose }) {
  const { updateCard } = useCanvasStore();
  const c = card.content || {};
  const ref = useRef(null);
  useOutsideClick(ref, onClose);
  const COLORS = ['#1a1a2e','#e63946','#f4a261','#2a9d8f','#3b82f6','#8b5cf6','#6b7280','#ffffff'];
  return (
    <div className="cp-popup lcp-popup" ref={ref}>
      <div className="cp-header">
        <span className="cp-title">Stroke color</span>
        <button className="cp-close" onClick={onClose}><FiX size={13} /></button>
      </div>
      <div className="cp-grid" style={{ padding: '8px 10px 10px' }}>
        {COLORS.map((col) => (
          <button key={col}
            className={`cp-swatch ${(c.color || '#1a1a2e') === col ? 'cp-swatch--active' : ''}`}
            style={{ background: col, border: col === '#ffffff' ? '1.5px solid #ddd' : 'none' }}
            onClick={() => { updateCard(card.id, { content: { ...c, color: col } }); onClose(); }}
          />
        ))}
        <input type="color" value={c.color || '#1a1a2e'}
          onChange={(e) => updateCard(card.id, { content: { ...c, color: e.target.value } })}
          style={{ width: 28, height: 28, padding: 0, border: 'none', borderRadius: 6, cursor: 'pointer' }}
        />
      </div>
    </div>
  );
}

/* ════════════════════════════════════════
   LINE LABEL PANEL
════════════════════════════════════════ */
function LineLabelPanel({ card, onClose }) {
  const { updateCard } = useCanvasStore();
  const c = card.content || {};
  const ref = useRef(null);
  useOutsideClick(ref, onClose);
  return (
    <div className="cp-popup lcp-popup" ref={ref} style={{ width: 200 }}>
      <div className="cp-header">
        <span className="cp-title">Label</span>
        <button className="cp-close" onClick={onClose}><FiX size={13} /></button>
      </div>
      <div style={{ padding: '8px 12px 12px' }}>
        <input
          autoFocus
          className="lcp-label-input"
          placeholder="Add a label…"
          value={c.label || ''}
          onChange={(e) => updateCard(card.id, { content: { ...c, label: e.target.value } })}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === 'Escape') onClose(); }}
        />
      </div>
    </div>
  );
}

/* ════════════════════════════════════════
   LINE WEIGHT PANEL
════════════════════════════════════════ */
function LineWeightPanel({ card, onClose }) {
  const { updateCard } = useCanvasStore();
  const c = card.content || {};
  const ref = useRef(null);
  useOutsideClick(ref, onClose);
  const WEIGHTS = [{ w: 1, label: 'Thin' }, { w: 2, label: 'Medium' }, { w: 4, label: 'Thick' }];
  return (
    <div className="cp-popup lcp-popup" ref={ref} style={{ width: 160 }}>
      <div className="cp-header">
        <span className="cp-title">Weight</span>
        <button className="cp-close" onClick={onClose}><FiX size={13} /></button>
      </div>
      <div style={{ padding: '6px 10px 10px', display: 'flex', flexDirection: 'column', gap: 4 }}>
        {WEIGHTS.map(({ w, label }) => (
          <button key={w}
            className={`lcp-weight-btn${(c.weight ?? 2) === w ? ' lcp-weight-btn--active' : ''}`}
            onClick={() => { updateCard(card.id, { content: { ...c, weight: w } }); onClose(); }}>
            <svg width="60" height={w + 8} style={{ flexShrink: 0 }}>
              <line x1="0" y1={(w + 8) / 2} x2="60" y2={(w + 8) / 2}
                stroke="currentColor" strokeWidth={w} strokeLinecap="round" />
            </svg>
            <span>{label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ════════════════════════════════════════
   LINE CONTEXT PANEL
════════════════════════════════════════ */
function LineContextPanel({ card }) {
  const { updateCard } = useCanvasStore();
  const [open, setOpen] = useState(null);
  const c = card.content || {};
  const color      = c.color      || '#1a1a2e';
  const startArrow = c.startArrow ?? 'none';
  const endArrow   = c.endArrow   ?? 'arrow';
  const dashed     = !!c.dashed;

  useEffect(() => { setOpen(null); }, [card.id]);

  const save = (patch) => updateCard(card.id, { content: { ...c, ...patch } });
  const tog  = (id)   => setOpen((p) => (p === id ? null : id));

  return (
    <div className="ctx-panel">

      {/* ── Color ── */}
      <button className={`ctx-btn${open === 'color' ? ' ctx-btn--active' : ''}`} onClick={() => tog('color')}>
        <div className="lcp-color-dot" style={{ background: color }} />
        <span className="ctx-label">Color</span>
      </button>

      {/* ── Start arrowhead ── */}
      <button className={`ctx-btn${startArrow !== 'none' ? ' ctx-btn--active' : ''}`}
        onClick={() => save({ startArrow: startArrow === 'none' ? 'arrow' : 'none' })}>
        <svg width="22" height="18" viewBox="0 0 22 18" fill="none">
          <path d="M20 9H3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
          <path d="M9 4L3 9l6 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
        <span className="ctx-label">Start</span>
      </button>

      {/* ── End arrowhead ── */}
      <button className={`ctx-btn${endArrow !== 'none' ? ' ctx-btn--active' : ''}`}
        onClick={() => save({ endArrow: endArrow === 'none' ? 'arrow' : 'none' })}>
        <svg width="22" height="18" viewBox="0 0 22 18" fill="none">
          <path d="M2 9h17" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
          <path d="M13 4l6 5-6 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
        <span className="ctx-label">End</span>
      </button>

      {/* ── Label ── */}
      <button className={`ctx-btn${open === 'label' ? ' ctx-btn--active' : ''}`} onClick={() => tog('label')}>
        <svg width="22" height="18" viewBox="0 0 22 18" fill="none">
          <rect x="2" y="4" width="18" height="11" rx="3" stroke="currentColor" strokeWidth="1.6"/>
          <line x1="6" y1="9" x2="16" y2="9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
        </svg>
        <span className="ctx-label">Label</span>
      </button>

      {/* ── Dashed ── */}
      <button className={`ctx-btn${dashed ? ' ctx-btn--active' : ''}`}
        onClick={() => save({ dashed: !dashed })}>
        <svg width="22" height="18" viewBox="0 0 22 18" fill="none">
          <line x1="1"  y1="9" x2="5"  y2="9" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"/>
          <line x1="8"  y1="9" x2="12" y2="9" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"/>
          <line x1="15" y1="9" x2="19" y2="9" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"/>
        </svg>
        <span className="ctx-label">Dashed</span>
      </button>

      {/* ── Weight ── */}
      <button className={`ctx-btn${open === 'weight' ? ' ctx-btn--active' : ''}`} onClick={() => tog('weight')}>
        <svg width="22" height="18" viewBox="0 0 22 18" fill="none">
          <line x1="2" y1="5"  x2="20" y2="5"  stroke="currentColor" strokeWidth="1"   strokeLinecap="round"/>
          <line x1="2" y1="9"  x2="20" y2="9"  stroke="currentColor" strokeWidth="2"   strokeLinecap="round"/>
          <line x1="2" y1="14" x2="20" y2="14" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round"/>
        </svg>
        <span className="ctx-label">Weight</span>
      </button>

      {open === 'color'  && <LineColorPanel  card={card} onClose={() => setOpen(null)} />}
      {open === 'label'  && <LineLabelPanel  card={card} onClose={() => setOpen(null)} />}
      {open === 'weight' && <LineWeightPanel card={card} onClose={() => setOpen(null)} />}
    </div>
  );
}

/* ════════════════════════════════════════
   CONTEXT PANEL
════════════════════════════════════════ */
export default function ContextPanel() {
  const { selectedIds, cards, openCommentsPanel } = useCanvasStore();
  const [openMenu, setOpenMenu] = useState(null);

  const selectedCard = selectedIds.length === 1 ? cards[selectedIds[0]] : null;

  useEffect(() => { setOpenMenu(null); }, [selectedIds]);

  /* draw and line cards use their own inline toolbars — no context panel */
  if (!selectedCard || selectedCard.type === 'draw') return null;
  if (selectedCard.type === 'line') return <LineContextPanel card={selectedCard} />;

  const toggle = (menu) => setOpenMenu((p) => (p === menu ? null : menu));

  const openDatabaseComments = () => {
    setOpenMenu(null);
    const cardEl = document.getElementById(`card-${selectedCard.id}`);
    const rect = cardEl?.getBoundingClientRect();
    openCommentsPanel(
      selectedCard.id,
      rect?.left ?? window.innerWidth / 2,
      (rect?.bottom ?? 80) + 10,
      rect?.width ?? 0
    );
  };

  const BTNS = [
    { id: 'color',     Icon: FiDroplet,      label: 'Color'    },
    { id: 'labels',    Icon: FiTag,          label: 'Labels'   },
    { id: 'reactions', Icon: FiSmile,        label: 'Reactions'},
    { id: 'comment',   Icon: FiMessageSquare,label: 'Comment'  },
  ];

  return (
    <div className="ctx-panel">
      {BTNS.map(({ id, Icon, label }) => (
        <button
          key={id}
          className={`ctx-btn ${openMenu === id ? 'ctx-btn--active' : ''}`}
          onClick={() => id === 'comment' ? openDatabaseComments() : toggle(id)}
          title={label}
        >
          <Icon size={18} />
          <span className="ctx-label">{label}</span>
        </button>
      ))}

      {openMenu === 'color'     && <ColorPanel     card={selectedCard} onClose={() => setOpenMenu(null)} />}
      {openMenu === 'labels'    && <LabelsPanel    card={selectedCard} onClose={() => setOpenMenu(null)} />}
      {openMenu === 'reactions' && <ReactionsPanel card={selectedCard} onClose={() => setOpenMenu(null)} />}
    </div>
  );
}
