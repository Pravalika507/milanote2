import { useEffect, useRef, useState } from 'react';
import { FiX, FiUpload, FiFileText, FiTrash2, FiChevronRight } from 'react-icons/fi';
import useCanvasStore from '../../store/useCanvasStore';
import './MediaLibrary.css';

export default function MediaLibrary() {
  const {
    mediaLibraryOpen,
    closeMediaLibrary,
    recentUploads,
    fetchUploads,
    addUploadToCanvas,
    deleteUpload,
  } = useCanvasStore();

  const inputRef = useRef(null);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    if (mediaLibraryOpen) fetchUploads();
  }, [mediaLibraryOpen]);

  const handleUpload = async (file) => {
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    try {
      const response = await fetch('/api/upload', { method: 'POST', body: fd });
      if (!response.ok) throw new Error('Upload failed');
      fetchUploads();
    } catch {
      alert('Upload failed');
    }
  };

  if (!mediaLibraryOpen) return null;

  const visibleUploads = showAll ? recentUploads : recentUploads.slice(0, 6);

  const renderUpload = (upload) => {
    const isPdf = upload.mimeType === 'application/pdf';

    return (
      <div
        key={upload.id}
        className="media-lib__saved-item"
        title={`Add ${upload.originalName} to the canvas`}
        onClick={() => { addUploadToCanvas(upload); closeMediaLibrary(); }}
      >
        <div className="media-lib__saved-preview">
          {isPdf ? (
            <FiFileText size={24} className="media-lib__pdf-icon" />
          ) : (
            <img src={upload.url} alt="" />
          )}
        </div>
        <div className="media-lib__saved-meta">
          <span className="media-lib__saved-name">{upload.originalName}</span>
          <span className="media-lib__saved-detail">
            {isPdf ? 'PDF' : 'Image'} · {(upload.size / 1024).toFixed(0)} KB
          </span>
        </div>
        <button
          className="media-lib__saved-delete"
          onClick={(event) => {
            event.stopPropagation();
            deleteUpload(upload.id);
          }}
          title="Remove saved item"
          aria-label={`Remove ${upload.originalName}`}
        >
          <FiTrash2 size={12} />
        </button>
      </div>
    );
  };

  return (
    <div className="media-lib">
      {/* Header */}
      <div className="media-lib__header">
        <span className="media-lib__title">Media Library</span>
        <button className="media-lib__close" onClick={closeMediaLibrary} title="Close">
          <FiX size={15} />
        </button>
      </div>

      {/* Upload button */}
      <button className="media-lib__upload-btn" onClick={() => inputRef.current?.click()}>
        <FiUpload size={13} />
        <span>Upload Image or PDF</span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/*,.pdf"
        style={{ display: 'none' }}
        onChange={(e) => { handleUpload(e.target.files[0]); e.target.value = ''; }}
      />

      {recentUploads.length === 0 ? (
        <div className="media-lib__empty">
          <FiUpload size={28} />
          <span>No uploads yet.<br />Upload an image or PDF to get started.</span>
        </div>
      ) : (
        <div className="media-lib__scroll">
          <div className="media-lib__section-heading">
            <div>
              <div className="media-lib__section-title">
                {showAll ? 'All saved media' : 'Recently saved'}
              </div>
              <div className="media-lib__section-count">
                {recentUploads.length} {recentUploads.length === 1 ? 'item' : 'items'}
              </div>
            </div>
            {recentUploads.length > 6 && (
              <button className="media-lib__see-all" onClick={() => setShowAll((value) => !value)}>
                {showAll ? 'Show recent' : 'See all'}
                <FiChevronRight className={showAll ? 'media-lib__chevron--open' : ''} size={13} />
              </button>
            )}
          </div>
          <div className="media-lib__saved-list">
            {visibleUploads.map(renderUpload)}
          </div>
        </div>
      )}
    </div>
  );
}
