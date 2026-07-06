import { useRef, useState } from 'react';
import { FiMusic, FiPlay, FiPause, FiUpload } from 'react-icons/fi';
import CardShell from './CardShell';
import useCanvasStore from '../../store/useCanvasStore';

export default function AudioCard({ card, isSelected, zoom }) {
  const { updateCard } = useCanvasStore();
  const content = card.content || {};
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    updateCard(card.id, { content: { ...content, url, name: file.name } });
  };

  const togglePlay = (e) => {
    e.stopPropagation();
    const el = audioRef.current;
    if (!el) return;
    if (playing) { el.pause(); setPlaying(false); }
    else         { el.play(); setPlaying(true); }
  };

  return (
    <CardShell card={card} isSelected={isSelected} zoom={zoom}>
      <div className="audio-card" onMouseDown={(e) => e.stopPropagation()}>
        {content.url ? (
          <>
            <audio ref={audioRef} src={content.url} onEnded={() => setPlaying(false)} />
            <div className="audio-player">
              <button className="audio-play-btn" onClick={togglePlay}>
                {playing ? <FiPause size={18} /> : <FiPlay size={18} />}
              </button>
              <div className="audio-info">
                <FiMusic size={13} />
                <span>{content.name || 'Audio file'}</span>
              </div>
            </div>
          </>
        ) : (
          <label className="audio-upload">
            <FiUpload size={22} opacity={0.35} />
            <span>Upload audio file</span>
            <input type="file" accept="audio/*" onChange={handleFile} style={{ display: 'none' }} />
          </label>
        )}
      </div>
    </CardShell>
  );
}
