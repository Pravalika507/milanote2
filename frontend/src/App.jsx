import { useEffect } from 'react';
import useCanvasStore from './store/useCanvasStore';
import Sidebar from './components/Sidebar/Sidebar';
import Canvas from './components/Canvas/Canvas';
import LayersPanel from './components/panels/LayersPanel';
import ZoomControls from './components/ZoomControls';
import ContextPanel from './components/ContextPanel/ContextPanel';
import DrawOverlay  from './components/Draw/DrawOverlay';
import ShapeOverlay from './components/Draw/ShapeOverlay';
import TopBar from './components/TopBar/TopBar';
import WelcomeScreen from './components/WelcomeScreen/WelcomeScreen';
import MediaLibrary from './components/MediaLibrary/MediaLibrary';
import SavedBoardsPanel from './components/SavedBoardsPanel/SavedBoardsPanel';
import CommentsPanel from './components/CommentsPanel/CommentsPanel';
import TrashPanel from './components/TrashPanel/TrashPanel';
import './App.css';

export default function App() {
  const {
    loadFirstBoard,
    loading,
    error,
    deleteSelected,
    undo,
    redo,
    clearSelection,
    selectedIds,
    selectAll,
    showLayersPanel,
    toggleLayersPanel,
    isDrawMode,
    isLineMode,
    boardId,
    needsBoardCreation,
  } = useCanvasStore();

  useEffect(() => { loadFirstBoard(); }, []);

  useEffect(() => {
    const handle = (e) => {
      if (!boardId) return; /* no board — ignore all shortcuts */
      const tag = e.target.tagName;
      const editing = tag === 'INPUT' || tag === 'TEXTAREA' || e.target.isContentEditable ||
        !!e.target.closest?.('[contenteditable="true"]');

      if (!editing) {
        if ((e.key === 'Delete' || e.key === 'Backspace') && selectedIds.length) {
          e.preventDefault();
          deleteSelected();
        }
        if (e.key === 'Escape') clearSelection();
        if (e.key === 'l' || e.key === 'L') toggleLayersPanel();
        if ((e.ctrlKey || e.metaKey) && e.key === 'a') { e.preventDefault(); selectAll(); }
      }
      if (!editing && (e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); undo(); }
      if (!editing && (e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.shiftKey && e.key === 'z'))) {
        e.preventDefault(); redo();
      }
    };
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, [deleteSelected, clearSelection, selectAll, toggleLayersPanel, undo, redo, boardId, selectedIds]);

  if (loading) {
    return (
      <div className="app-loading">
        <div className="app-loading__spinner" />
        <span>Loading…</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="app-error">
        <p>⚠️ {error}</p>
        <button onClick={loadFirstBoard}>Retry</button>
      </div>
    );
  }

  return (
    <div className="app">
      {/* Welcome screen blocks everything until a board is named */}
      {needsBoardCreation && <WelcomeScreen />}

      <Sidebar disabled={!boardId} />

      <div className="app-main">
        {boardId && <TopBar />}
        <Canvas />
      </div>

      {boardId && !isDrawMode && !isLineMode && <ContextPanel />}
      {boardId && !isDrawMode && showLayersPanel && <LayersPanel />}
      {boardId && !isDrawMode && <ZoomControls />}
      {boardId && isDrawMode && <DrawOverlay />}
      {boardId && isLineMode && <ShapeOverlay />}
      {boardId && <MediaLibrary />}
      <SavedBoardsPanel />
      <CommentsPanel />
      <TrashPanel />
    </div>
  );
}
