import { FiMinus, FiPlus, FiMaximize } from 'react-icons/fi';
import useCanvasStore from '../store/useCanvasStore';
import './ZoomControls.css';

export default function ZoomControls() {
  const { canvas, setZoom, resetView, toggleLayersPanel, showLayersPanel } = useCanvasStore();
  const pct = Math.round(canvas.zoom * 100);

  return (
    <div className="zoom-controls">
      <button className="zoom-btn" onClick={() => setZoom(canvas.zoom * 0.8)} title="Zoom out">
        <FiMinus size={16} />
      </button>

      <span className="zoom-label">{pct}%</span>

      <button className="zoom-btn" onClick={() => setZoom(canvas.zoom * 1.25)} title="Zoom in">
        <FiPlus size={16} />
      </button>

      <button className="zoom-btn" onClick={resetView} title="Reset view">
        <FiMaximize size={15} />
      </button>

      <button
        className={`zoom-btn layers-toggle ${showLayersPanel ? 'active' : ''}`}
        onClick={toggleLayersPanel}
        title="Toggle layers panel (L)"
      >
        <span style={{ fontSize: 12, fontWeight: 700 }}>☰</span>
      </button>
    </div>
  );
}
