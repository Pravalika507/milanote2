import { FiX, FiFileText, FiLink, FiCheckSquare, FiGrid, FiImage, FiEdit2 } from 'react-icons/fi';
import useCanvasStore from '../../store/useCanvasStore';
import './LayersPanel.css';

const TYPE_ICONS = {
  note:  FiFileText,
  link:  FiLink,
  todo:  FiCheckSquare,
  board: FiGrid,
  image: FiImage,
  draw:  FiEdit2,
};

const TYPE_LABELS = {
  note: 'Note',
  link: 'Link',
  todo: 'To-do',
  board: 'Board',
  image: 'Image',
  draw: 'Drawing',
};

function getCardLabel(card) {
  const c = card.content || {};
  if (card.type === 'note') return c.text?.slice(0, 28) || 'Empty note';
  if (card.type === 'link') return c.title || c.url || 'Link card';
  if (card.type === 'todo') return c.title || 'To-do list';
  if (card.type === 'board') return c.title || 'Board';
  if (card.type === 'image') return c.caption || 'Image';
  return TYPE_LABELS[card.type] || card.type;
}

export default function LayersPanel() {
  const { cards, selectedIds, selectCard, toggleLayersPanel } = useCanvasStore();

  const cardList = Object.values(cards).sort((a, b) => (b.zIndex ?? 0) - (a.zIndex ?? 0));

  return (
    <aside className="layers-panel">
      <div className="layers-header">
        <span className="layers-title">Layers</span>
        <button className="layers-close" onClick={toggleLayersPanel}>
          <FiX size={16} />
        </button>
      </div>

      <div className="layers-count">{cardList.length} item{cardList.length !== 1 ? 's' : ''}</div>

      <div className="layers-list">
        {cardList.length === 0 && (
          <div className="layers-empty">No cards on canvas</div>
        )}
        {cardList.map((card) => {
          const Icon = TYPE_ICONS[card.type] || FiFileText;
          const isSelected = selectedIds.includes(card.id);
          return (
            <div
              key={card.id}
              className={`layer-item ${isSelected ? 'layer-item--selected' : ''}`}
              onClick={() => selectCard(card.id)}
            >
              <Icon size={15} className="layer-icon" />
              <div className="layer-info">
                <span className="layer-label">{getCardLabel(card)}</span>
                <span className="layer-type">{TYPE_LABELS[card.type] || card.type}</span>
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
