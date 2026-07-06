import { useState } from 'react';
import useCanvasStore from '../../store/useCanvasStore';
import './WelcomeScreen.css';

export default function WelcomeScreen() {
  const { createNamedBoard } = useCanvasStore();
  const [name, setName] = useState('');

  const handleCreate = () => {
    if (!name.trim()) return;
    createNamedBoard(name);
  };

  return (
    <div className="welcome-overlay">
      <div className="welcome-card">
        <div className="welcome-logo">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
            <rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>
          </svg>
        </div>

        <h1 className="welcome-title">Welcome to Milanote</h1>
        <p className="welcome-sub">Name your board to unlock all features</p>

        <input
          className="welcome-input"
          type="text"
          placeholder="e.g. Project Ideas, Design System…"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
          autoFocus
          maxLength={80}
        />

        <button
          className="welcome-btn"
          onClick={handleCreate}
          disabled={!name.trim()}
        >
          Create Board →
        </button>
      </div>
    </div>
  );
}
