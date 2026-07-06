import { useState } from 'react';
import { FiLink, FiExternalLink } from 'react-icons/fi';
import CardShell from './CardShell';
import useCanvasStore from '../../store/useCanvasStore';

export default function LinkCard({ card, isSelected, zoom }) {
  const { updateCard } = useCanvasStore();
  const [inputUrl, setInputUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const content = card.content || {};

  const fetchPreview = async () => {
    const url = inputUrl.trim();
    if (!url) return;
    const full = url.startsWith('http') ? url : `https://${url}`;
    setLoading(true);
    try {
      const res = await fetch('/api/link-preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: full }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        /* backend failed — save URL as fallback so card still shows */
        const hostname = (() => { try { return new URL(full).hostname.replace('www.',''); } catch { return full; } })();
        updateCard(card.id, { content: { url: full, title: hostname, description: '', image: null, favicon: null, fetched: true } });
      } else {
        updateCard(card.id, { content: { ...data, fetched: true } });
      }
    } catch {
      const hostname = (() => { try { return new URL(full).hostname.replace('www.',''); } catch { return full; } })();
      updateCard(card.id, { content: { url: full, title: hostname, description: '', image: null, favicon: null, fetched: true } });
    } finally {
      setLoading(false);
    }
  };

  const domain = (() => {
    try { return new URL(content.url || '').hostname.replace('www.', ''); }
    catch { return content.url || ''; }
  })();

  return (
    <CardShell card={card} isSelected={isSelected} zoom={zoom} style={{ background: '#fff' }}>
      {!content.fetched ? (
        <div className="link-input-wrap">
          <div className="link-input-icon"><FiLink /></div>
          <p className="link-input-hint">Paste a URL to create a link preview</p>
          <div className="link-input-row">
            <input
              className="link-input"
              type="url"
              value={inputUrl}
              onChange={(e) => setInputUrl(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchPreview()}
              onMouseDown={(e) => e.stopPropagation()}
              placeholder="https://example.com"
              autoFocus
            />
            <button
              className="link-submit-btn"
              onClick={fetchPreview}
              disabled={loading || !inputUrl.trim()}
            >
              {loading ? '…' : 'Add'}
            </button>
          </div>
        </div>
      ) : (
        <div
          className="link-preview"
          onClick={() => window.open(content.url, '_blank', 'noopener')}
        >
          {content.image && (
            <img className="link-preview__img" src={content.image} alt={content.title} />
          )}
          <div className="link-preview__title">{content.title || domain}</div>
          {content.description && (
            <div className="link-preview__desc">{content.description}</div>
          )}
          <div className="link-preview__meta">
            {content.favicon && (
              <img className="link-preview__favicon" src={content.favicon} alt="" />
            )}
            <span className="link-preview__domain">{domain}</span>
            <span className="link-preview__open">
              Visit <FiExternalLink size={10} style={{ verticalAlign: 'middle' }} />
            </span>
          </div>
        </div>
      )}
    </CardShell>
  );
}
