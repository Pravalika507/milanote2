import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import { TextStyle } from '@tiptap/extension-text-style';
import Color from '@tiptap/extension-color';
import FontFamily from '@tiptap/extension-font-family';
import Placeholder from '@tiptap/extension-placeholder';
import { useState, useRef, useCallback, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  FiBold, FiItalic, FiUnderline, FiCode,
  FiAlignLeft, FiAlignCenter, FiAlignRight, FiChevronDown,
} from 'react-icons/fi';
import './AIEditor.css';

/* ── Font options ── */
const FONTS = [
  { label: 'Default',    value: null,                                      css: 'inherit' },
  { label: 'Sans-Serif', value: 'Inter, Arial, sans-serif',                css: 'Inter, Arial, sans-serif' },
  { label: 'Serif',      value: "Georgia, 'Times New Roman', serif",       css: "Georgia, 'Times New Roman', serif" },
  { label: 'Monospace',  value: "'Fira Mono', 'Courier New', monospace",   css: "'Fira Mono', 'Courier New', monospace" },
  { label: 'Handwriting', value: 'Caveat, cursive',                        css: 'Caveat, cursive' },
  { label: 'Playfair',   value: "'Playfair Display', serif",               css: "'Playfair Display', serif" },
  { label: 'Nunito',     value: 'Nunito, sans-serif',                      css: 'Nunito, sans-serif' },
  { label: 'Pacifico',   value: 'Pacifico, cursive',                       css: 'Pacifico, cursive' },
];

function normaliseContent(raw) {
  if (!raw || raw.trim() === '') return '';
  if (raw.startsWith('<')) return raw;
  return `<p>${raw}</p>`;
}

/* ── Custom floating bubble menu ── */
function BubbleToolbar({ editor }) {
  const [pos,          setPos]          = useState(null);
  const [replaceMode,  setReplaceMode]  = useState(false);
  const [replaceInput, setReplaceInput] = useState('');
  const [showFontMenu, setShowFontMenu] = useState(false);
  const replaceRef = useRef(null);

  useEffect(() => {
    if (!editor) return;
    const update = () => {
      const { selection } = editor.state;
      if (selection.empty) { setPos(null); setReplaceMode(false); setShowFontMenu(false); return; }
      try {
        const { from, to } = selection;
        const start = editor.view.coordsAtPos(from);
        const end   = editor.view.coordsAtPos(to);
        const midX  = (start.left + end.right) / 2;
        setPos({ top: start.top, left: midX });
      } catch { setPos(null); }
    };
    editor.on('selectionUpdate', update);
    editor.on('transaction',     update);
    return () => {
      editor.off('selectionUpdate', update);
      editor.off('transaction',     update);
    };
  }, [editor]);

  if (!pos || !editor) return null;

  const TOOLBAR_H = 42;
  const TOOLBAR_W = 520;
  const top  = Math.max(4, pos.top - TOOLBAR_H - 8);
  const left = Math.max(4, Math.min(pos.left - TOOLBAR_W / 2, window.innerWidth - TOOLBAR_W - 8));

  const doReplace = () => {
    if (!replaceInput.trim()) return;
    editor.chain().focus().deleteSelection().insertContent(replaceInput.trim()).run();
    setReplaceMode(false);
    setReplaceInput('');
  };

  const currentFontValue = editor.getAttributes('textStyle')?.fontFamily || null;
  const currentFontLabel = FONTS.find((f) => f.value === currentFontValue)?.label || 'Font';
  const currentFontCss   = FONTS.find((f) => f.value === currentFontValue)?.css || 'inherit';

  /* current text color for the A indicator */
  const currentColor = editor.getAttributes('textStyle')?.color || '#ffffff';

  return createPortal(
    <div
      className="aibubble"
      style={{ position: 'fixed', top, left, zIndex: 9999 }}
      onMouseDown={(e) => e.stopPropagation()}
    >
      {!replaceMode ? (
        <div className="aibubble__row">

          {/* ── Font family picker ── */}
          <div className="aibubble__font-wrap">
            <button
              className="aibubble__font-btn"
              onMouseDown={(e) => { e.preventDefault(); setShowFontMenu((p) => !p); }}
              title="Font family"
            >
              <span style={{ fontFamily: currentFontCss }}>{currentFontLabel}</span>
              <FiChevronDown size={9} />
            </button>

            {showFontMenu && (
              <div className="aibubble__font-menu">
                {FONTS.map((f) => (
                  <button
                    key={f.label}
                    className={`aibubble__font-opt ${currentFontValue === f.value ? 'aibubble__font-opt--active' : ''}`}
                    style={{ fontFamily: f.css }}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      if (f.value) {
                        editor.chain().focus().setFontFamily(f.value).run();
                      } else {
                        editor.chain().focus().unsetFontFamily().run();
                      }
                      setShowFontMenu(false);
                    }}
                  >
                    {f.label}
                    <span className="aibubble__font-preview">Aa</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="aibubble__sep" />

          {/* ── Format buttons ── */}
          <button className={`aibubble__btn ${editor.isActive('bold')      ? 'aibubble__btn--on' : ''}`}
            onMouseDown={(e) => { e.preventDefault(); editor.chain().focus().toggleBold().run(); }}
            title="Bold"><FiBold size={12} /></button>

          <button className={`aibubble__btn ${editor.isActive('italic')    ? 'aibubble__btn--on' : ''}`}
            onMouseDown={(e) => { e.preventDefault(); editor.chain().focus().toggleItalic().run(); }}
            title="Italic"><FiItalic size={12} /></button>

          <button className={`aibubble__btn ${editor.isActive('underline') ? 'aibubble__btn--on' : ''}`}
            onMouseDown={(e) => { e.preventDefault(); editor.chain().focus().toggleUnderline().run(); }}
            title="Underline"><FiUnderline size={12} /></button>

          <button className={`aibubble__btn ${editor.isActive('code')      ? 'aibubble__btn--on' : ''}`}
            onMouseDown={(e) => { e.preventDefault(); editor.chain().focus().toggleCode().run(); }}
            title="Code"><FiCode size={12} /></button>

          <div className="aibubble__sep" />

          {/* ── Headings ── */}
          {['H1','H2','H3'].map((h, i) => (
            <button key={h}
              className={`aibubble__btn aibubble__btn--txt ${editor.isActive('heading', { level: i+1 }) ? 'aibubble__btn--on' : ''}`}
              onMouseDown={(e) => { e.preventDefault(); editor.chain().focus().toggleHeading({ level: i+1 }).run(); }}
              title={`Heading ${i+1}`}>{h}</button>
          ))}

          <div className="aibubble__sep" />

          {/* ── Alignment ── */}
          <button className={`aibubble__btn ${editor.isActive({ textAlign: 'left'   }) ? 'aibubble__btn--on' : ''}`}
            onMouseDown={(e) => { e.preventDefault(); editor.chain().focus().setTextAlign('left').run(); }}
            title="Align left"><FiAlignLeft size={12} /></button>

          <button className={`aibubble__btn ${editor.isActive({ textAlign: 'center' }) ? 'aibubble__btn--on' : ''}`}
            onMouseDown={(e) => { e.preventDefault(); editor.chain().focus().setTextAlign('center').run(); }}
            title="Align center"><FiAlignCenter size={12} /></button>

          <button className={`aibubble__btn ${editor.isActive({ textAlign: 'right'  }) ? 'aibubble__btn--on' : ''}`}
            onMouseDown={(e) => { e.preventDefault(); editor.chain().focus().setTextAlign('right').run(); }}
            title="Align right"><FiAlignRight size={12} /></button>

          <div className="aibubble__sep" />

          {/* ── Text color ── */}
          <label className="aibubble__color" title="Text color"
            style={{ '--indicator': currentColor }}>
            A
            <input
              type="color"
              value={currentColor === '#ffffff' ? '#ffffff' : currentColor}
              onChange={(e) => editor.chain().focus().setColor(e.target.value).run()}
              style={{ display: 'none' }}
            />
          </label>

          <div className="aibubble__sep" />

          {/* ── Replace ── */}
          <button className="aibubble__btn aibubble__btn--replace"
            onMouseDown={(e) => {
              e.preventDefault();
              setReplaceMode(true);
              setReplaceInput('');
              setTimeout(() => replaceRef.current?.focus(), 60);
            }}
            title="Replace selected text">↺ Replace</button>
        </div>
      ) : (
        <div className="aibubble__ai">
          <div className="aibubble__ask-row">
            <input
              ref={replaceRef}
              className="aibubble__ask-input"
              placeholder="Type replacement text… (Enter to apply)"
              value={replaceInput}
              onChange={(e) => setReplaceInput(e.target.value)}
              onMouseDown={(e) => e.stopPropagation()}
              onKeyDown={(e) => {
                if (e.key === 'Enter')  { e.preventDefault(); doReplace(); }
                if (e.key === 'Escape') { setReplaceMode(false); setReplaceInput(''); }
              }}
            />
            <button className="aibubble__send"
              onMouseDown={(e) => { e.preventDefault(); doReplace(); }}
              disabled={!replaceInput.trim()}>↵</button>
            <button className="aibubble__cancel"
              onMouseDown={(e) => { e.preventDefault(); setReplaceMode(false); setReplaceInput(''); }}
              title="Cancel">✕</button>
          </div>
        </div>
      )}
    </div>,
    document.body
  );
}

export default function AIEditor({ content, onChange, placeholder = 'Start typing…' }) {
  const pendingRef = useRef(null);

  const flush = useCallback(() => {
    if (pendingRef.current !== null) {
      onChange?.(pendingRef.current);
      pendingRef.current = null;
    }
  }, [onChange]);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      TextStyle,
      Color,
      FontFamily,
      Placeholder.configure({ placeholder, emptyEditorClass: 'ai-editor--empty' }),
    ],
    content: normaliseContent(content),
    onUpdate: ({ editor }) => {
      pendingRef.current = editor.getHTML();
    },
    onBlur: ({ editor }) => {
      onChange?.(editor.getHTML());
      pendingRef.current = null;
    },
  });

  useEffect(() => () => flush(), [flush]);

  if (!editor) return null;

  return (
    <div className="ai-editor">
      <BubbleToolbar editor={editor} />
      <EditorContent editor={editor} />
    </div>
  );
}
