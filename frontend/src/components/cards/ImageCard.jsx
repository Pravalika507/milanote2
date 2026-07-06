import { useRef } from 'react';
import { FiImage, FiFileText, FiExternalLink } from 'react-icons/fi';
import CardShell from './CardShell';
import useCanvasStore from '../../store/useCanvasStore';

export default function ImageCard({ card, isSelected, zoom }) {
  const { updateCard, fetchUploads } = useCanvasStore();
  const inputRef = useRef(null);
  const content = card.content || {};

  const upload = async (file) => {
    if (!file) return;
    const isPdf = file.type === 'application/pdf';
    if (!file.type.startsWith('image/') && !isPdf) return;

    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      if (!res.ok) throw new Error('Upload failed');
      const data = await res.json();
      updateCard(card.id, {
        content: {
          ...content,
          src: data.url,
          mimeType: data.mimeType,
          originalName: data.originalName,
        },
      });
      fetchUploads(); /* keep media library in sync */
    } catch {
      alert('Upload failed');
    }
  };

  const isPdf = content.mimeType === 'application/pdf';

  return (
    <CardShell
      card={card}
      isSelected={isSelected}
      zoom={zoom}
      noPad
      style={{ background: '#f8fafc' }}
    >
      <div className="image-card-inner">
        {/* ── PDF view ── */}
        {content.src && isPdf ? (
          <div className="pdf-card">
            <div className="pdf-card__icon">
              <FiFileText size={36} />
            </div>
            <span className="pdf-card__name">{content.originalName || 'Document.pdf'}</span>
            <a
              className="pdf-card__open"
              href={content.src}
              target="_blank"
              rel="noreferrer"
              onMouseDown={(e) => e.stopPropagation()}
            >
              <FiExternalLink size={12} /> Open PDF
            </a>
            <div className="image-caption-wrap">
              <input
                className="image-caption"
                value={content.caption || ''}
                onChange={(e) =>
                  updateCard(card.id, { content: { ...content, caption: e.target.value } })
                }
                onMouseDown={(e) => e.stopPropagation()}
                placeholder="Add a caption…"
              />
            </div>
          </div>
        ) : content.src ? (
          /* ── Image view ── */
          <>
            <div className="image-preview">
              <img src={content.src} alt={content.caption || 'Image'} />
            </div>
            <div className="image-caption-wrap">
              <input
                className="image-caption"
                value={content.caption || ''}
                onChange={(e) =>
                  updateCard(card.id, { content: { ...content, caption: e.target.value } })
                }
                onMouseDown={(e) => e.stopPropagation()}
                placeholder="Add a caption…"
              />
            </div>
          </>
        ) : (
          /* ── Drop zone ── */
          <div
            className="image-drop-zone"
            onClick={() => inputRef.current?.click()}
            onDrop={(e) => { e.preventDefault(); upload(e.dataTransfer.files[0]); }}
            onDragOver={(e) => e.preventDefault()}
          >
            <div className="image-drop-zone__icon"><FiImage size={22} /></div>
            <span className="image-drop-zone__text">Click or drop file</span>
            <span className="image-drop-zone__sub">PNG · JPG · GIF · PDF up to 50MB</span>
            <input
              ref={inputRef}
              type="file"
              accept="image/*,.pdf"
              style={{ display: 'none' }}
              onChange={(e) => upload(e.target.files[0])}
            />
          </div>
        )}
      </div>
    </CardShell>
  );
}
