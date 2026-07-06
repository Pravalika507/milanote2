import { useState } from 'react';
import { FiRotateCcw, FiTrash2, FiX } from 'react-icons/fi';
import useCanvasStore from '../../store/useCanvasStore';
import './TrashPanel.css';

const LABELS = {
  note: 'Note', link: 'Link', todo: 'To-do', image: 'Image', board: 'Board',
  draw: 'Drawing', line: 'Line', video: 'Video', audio: 'Audio', table: 'Table',
};

function itemTitle(item) {
  const content = item.content || {};
  return content.title || content.caption || content.text?.replace(/<[^>]*>/g, '').slice(0, 60)
    || content.originalName || LABELS[item.type] || 'Untitled item';
}

function daysRemaining(deletedAt) {
  const expires = new Date(deletedAt).getTime() + 90 * 24 * 60 * 60 * 1000;
  return Math.max(0, Math.ceil((expires - Date.now()) / (24 * 60 * 60 * 1000)));
}

export default function TrashPanel() {
  const {
    trashOpen, trashItems, trashLoading, closeTrash,
    restoreTrashItem, permanentlyDeleteTrashItem, emptyTrash,
  } = useCanvasStore();
  const [tab, setTab] = useState('mine');

  if (!trashOpen) return null;

  const visible = trashItems.filter((item) =>
    tab === 'mine' ? (item.deletedBy || 'You') === 'You' : item.deletedBy && item.deletedBy !== 'You'
  );

  const permanentlyDelete = (item) => {
    if (window.confirm(`Permanently delete “${itemTitle(item)}”? This cannot be undone.`)) {
      permanentlyDeleteTrashItem(item.id);
    }
  };

  const empty = () => {
    if (window.confirm('Permanently delete every item in the trash? This cannot be undone.')) emptyTrash();
  };

  return (
    <div className="trash-backdrop" onMouseDown={(e) => e.target === e.currentTarget && closeTrash()}>
      <section className="trash-panel" role="dialog" aria-modal="true" aria-label="Trash">
        <header className="trash-header">
          <div>
            <h2>Trash</h2>
            <p>Deleted content is kept for 3 months.</p>
          </div>
          <button className="trash-icon-btn" onClick={closeTrash} aria-label="Close trash"><FiX /></button>
        </header>

        <div className="trash-tabs" role="tablist">
          <button className={tab === 'mine' ? 'active' : ''} onClick={() => setTab('mine')}>Deleted by me</button>
          <button className={tab === 'others' ? 'active' : ''} onClick={() => setTab('others')}>Deleted by others</button>
        </div>

        <div className="trash-list">
          {trashLoading && <div className="trash-empty">Loading trash…</div>}
          {!trashLoading && !visible.length && (
            <div className="trash-empty"><FiTrash2 size={30} /><strong>Trash is empty</strong><span>Deleted items will appear here.</span></div>
          )}
          {!trashLoading && visible.map((item) => (
            <article className="trash-item" key={item.id}>
              <div className={`trash-item__type trash-item__type--${item.type}`}>{LABELS[item.type]?.[0] || '?'}</div>
              <div className="trash-item__body">
                <strong>{itemTitle(item)}</strong>
                <span>{LABELS[item.type] || item.type} · {item.board?.name || 'Unknown board'}</span>
                <small>Deleted {new Date(item.deletedAt).toLocaleDateString()} · {daysRemaining(item.deletedAt)} days remaining</small>
              </div>
              <div className="trash-item__actions">
                <button onClick={() => restoreTrashItem(item.id)} title="Restore"><FiRotateCcw /> Restore</button>
                <button className="danger" onClick={() => permanentlyDelete(item)} title="Delete permanently"><FiTrash2 /></button>
              </div>
            </article>
          ))}
        </div>

        <footer className="trash-footer">
          <span>{trashItems.length} item{trashItems.length === 1 ? '' : 's'} in trash</span>
          <button className="trash-empty-btn" disabled={!trashItems.length} onClick={empty}>Empty trash</button>
        </footer>
      </section>
    </div>
  );
}
