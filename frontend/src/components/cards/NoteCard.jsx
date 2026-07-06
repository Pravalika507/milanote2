import { useCallback } from 'react';
import CardShell from './CardShell';
import AIEditor from '../AIEditor/AIEditor';
import useCanvasStore from '../../store/useCanvasStore';

export default function NoteCard({ card, isSelected, zoom }) {
  const { updateCard } = useCanvasStore();
  const content = card.content || {};

  const handleChange = useCallback(
    (html) => updateCard(card.id, { content: { ...content, text: html } }),
    [card.id, content, updateCard]
  );

  return (
    <CardShell card={card} isSelected={isSelected} zoom={zoom}>
      <AIEditor
        content={content.text || ''}
        onChange={handleChange}
        placeholder="Start typing…"
      />

      {/* Drag handle — drag this onto a To-do card to use note text as description */}
      <div
        className="note-drag-handle"
        draggable
        onDragStart={(e) => {
          e.stopPropagation();
          e.dataTransfer.effectAllowed = 'copy';
          e.dataTransfer.setData('merge-card-id',   card.id);
          e.dataTransfer.setData('merge-card-text', content.text || '');
        }}
        onMouseDown={(e) => e.stopPropagation()}
        title="Drag onto a To-do card to use as description"
      >
        <svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor">
          <circle cx="2" cy="2" r="1.3"/><circle cx="8" cy="2" r="1.3"/>
          <circle cx="2" cy="5" r="1.3"/><circle cx="8" cy="5" r="1.3"/>
          <circle cx="2" cy="8" r="1.3"/><circle cx="8" cy="8" r="1.3"/>
        </svg>
        <span>Drag to To-do</span>
      </div>
    </CardShell>
  );
}
