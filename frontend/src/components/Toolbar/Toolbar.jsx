import { FiCopy, FiTrash2, FiLock, FiArrowUp, FiArrowDown } from 'react-icons/fi';
import useCanvasStore from '../../store/useCanvasStore';
import './Toolbar.css';

const COLORS = [
  { color: '#ffffff', label: 'White' },
  { color: '#fef9c3', label: 'Yellow' },
  { color: '#fce7f3', label: 'Pink' },
  { color: '#dbeafe', label: 'Blue' },
  { color: '#dcfce7', label: 'Green' },
  { color: '#f3e8ff', label: 'Purple' },
  { color: '#ffe4cc', label: 'Orange' },
];

export default function Toolbar() {
  const { selectedIds, cards, deleteSelected, duplicateSelected, updateCard } = useCanvasStore();

  if (!selectedIds.length) return null;

  const firstCard = cards[selectedIds[0]];

  const setColor = (color) => {
    selectedIds.forEach((id) => {
      updateCard(id, {
        content: { ...cards[id]?.content, color },
      });
    });
  };

  const bringForward = () => {
    selectedIds.forEach((id) => {
      updateCard(id, { zIndex: (cards[id]?.zIndex ?? 1) + 1 });
    });
  };

  const sendBackward = () => {
    selectedIds.forEach((id) => {
      const z = cards[id]?.zIndex ?? 1;
      if (z > 1) updateCard(id, { zIndex: z - 1 });
    });
  };

  return (
    <div className="toolbar">
      {/* Color swatches */}
      <div className="toolbar-colors">
        {COLORS.map(({ color, label }) => (
          <button
            key={color}
            className="toolbar-swatch"
            style={{
              background: color,
              outline: firstCard?.content?.color === color ? '2px solid #4a90e2' : 'none',
            }}
            onClick={() => setColor(color)}
            title={label}
          />
        ))}
      </div>

      <div className="toolbar-sep" />

      <button className="toolbar-btn" onClick={duplicateSelected} title="Duplicate">
        <FiCopy size={15} />
      </button>

      <button className="toolbar-btn" onClick={bringForward} title="Bring forward">
        <FiArrowUp size={15} />
      </button>

      <button className="toolbar-btn" onClick={sendBackward} title="Send backward">
        <FiArrowDown size={15} />
      </button>

      <div className="toolbar-sep" />

      <button
        className="toolbar-btn toolbar-btn--danger"
        onClick={deleteSelected}
        title="Delete selected"
      >
        <FiTrash2 size={15} />
      </button>
    </div>
  );
}
