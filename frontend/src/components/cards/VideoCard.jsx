import { useEffect, useState } from 'react';
import { FiVideo, FiExternalLink } from 'react-icons/fi';
import CardShell from './CardShell';
import useCanvasStore from '../../store/useCanvasStore';

function normalizeUrl(value) {
  const url = value?.trim();
  if (!url) return '';
  if (url.startsWith('/') || /^(blob:|data:)/i.test(url)) return url;
  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}

function getVideoSource(value, mimeType) {
  const url = normalizeUrl(value);
  if (!url) return null;
  try {
    const u = new URL(url, window.location.origin);
    const host = u.hostname.toLowerCase().replace(/^www\./, '');

    // YouTube watch, Shorts, live, embed, and youtu.be links.
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      const parts = u.pathname.split('/').filter(Boolean);
      const id = u.searchParams.get('v') ||
        (['shorts', 'live', 'embed'].includes(parts[0]) ? parts[1] : null);
      if (id && /^[\w-]{6,}$/.test(id)) {
        return { kind: 'embed', url: `https://www.youtube.com/embed/${id}` };
      }
    }
    if (host === 'youtu.be') {
      const id = u.pathname.split('/').filter(Boolean)[0];
      if (id && /^[\w-]{6,}$/.test(id)) {
        return { kind: 'embed', url: `https://www.youtube.com/embed/${id}` };
      }
    }

    // Vimeo URLs, including player.vimeo.com/video/:id.
    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const id = u.pathname.split('/').filter(Boolean).find((part) => /^\d+$/.test(part));
      if (id) return { kind: 'embed', url: `https://player.vimeo.com/video/${id}` };
    }

    // Uploaded files and direct browser-playable video URLs.
    if (mimeType?.startsWith('video/') || /\.(mp4|webm|ogg|ogv|mov|m4v)(?:$)/i.test(u.pathname)) {
      return { kind: 'direct', url };
    }

    return { kind: 'external', url };
  } catch {
    return null;
  }
}

export default function VideoCard({ card, isSelected, zoom }) {
  const { updateCard } = useCanvasStore();
  const content = card.content || {};
  const savedUrl = content.url || content.src || '';
  const [draft, setDraft] = useState(savedUrl);
  const [editing, setEditing] = useState(!savedUrl);
  const [playbackError, setPlaybackError] = useState(false);

  const source = getVideoSource(savedUrl, content.mimeType);

  useEffect(() => {
    setPlaybackError(false);
  }, [savedUrl]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const url = normalizeUrl(draft);
    if (!getVideoSource(url)) return;
    updateCard(card.id, { content: { ...content, url, src: null } });
    setEditing(false);
    setDraft(url);
  };

  return (
    <CardShell card={card} isSelected={isSelected} zoom={zoom} noPad>
      <div className="video-card">
        {source && !editing ? (
          <>
            {source.kind === 'embed' && (
              <iframe
                className="video-iframe"
                src={source.url}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
                title="video"
              />
            )}
            {source.kind === 'direct' && !playbackError && (
              <video
                className="video-player"
                src={source.url}
                controls
                playsInline
                preload="metadata"
                onError={() => setPlaybackError(true)}
              >
                Your browser cannot play this video.
              </video>
            )}
            {(source.kind === 'external' || playbackError) && (
              <div className="video-external">
                <FiVideo size={28} opacity={0.35} />
                <p>This provider cannot be embedded directly.</p>
                <a href={source.url} target="_blank" rel="noopener noreferrer">
                  <FiExternalLink size={14} /> Open video
                </a>
              </div>
            )}
            <button
              className="video-change-btn"
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => { e.stopPropagation(); setDraft(savedUrl); setEditing(true); }}
            >
              Change URL
            </button>
          </>
        ) : (
          <div className="video-placeholder" onMouseDown={(e) => e.stopPropagation()}>
            <FiVideo size={28} opacity={0.3} />
            <p>Paste a YouTube, Vimeo, or direct video URL</p>
            <form onSubmit={handleSubmit} className="video-url-form">
              <input
                className="video-url-input"
                type="text"
                inputMode="url"
                placeholder="YouTube, Vimeo, or https://site/video.mp4"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                autoFocus
              />
              <button type="submit" className="video-url-submit">Embed</button>
            </form>
          </div>
        )}
      </div>
    </CardShell>
  );
}
