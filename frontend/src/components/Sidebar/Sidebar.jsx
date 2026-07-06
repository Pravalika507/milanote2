import {
  FiFileText, FiLink, FiCheckSquare, FiGrid, FiColumns,
  FiImage, FiUpload, FiEdit2, FiTrash2, FiArrowRight, FiVideo, FiMusic, FiFolder,
} from "react-icons/fi";
import { useState } from "react";
import useCanvasStore from "../../store/useCanvasStore";
import "./Sidebar.css";

const CONTENT_TOOLS = [
  { id: "note",  Icon: FiFileText,    label: "Note" },
  { id: "link",  Icon: FiLink,        label: "Link" },
  { id: "todo",  Icon: FiCheckSquare, label: "To-do" },
  { id: "board", Icon: FiGrid,        label: "Board" },
  { id: "table", Icon: FiColumns,     label: "Table" },
];

const MEDIA_TOOLS = [
  { id: "image", Icon: FiImage,      label: "Add Image" },
  { id: "draw",  Icon: FiEdit2,      label: "Draw" },
  { id: "line",  Icon: FiArrowRight, label: "Line" },
  { id: "video", Icon: FiVideo,      label: "Video" },
  { id: "audio", Icon: FiMusic,      label: "Audio" },
];

export default function Sidebar({ disabled = false }) {
  const [tooltip, setTooltip] = useState(null);
  const {
    canvas, addCard,
    enterDrawMode, enterLineMode,
    needsBoardCreation, toggleMediaLibrary, openTrash, trashOpen,
    toggleSavedBoards, savedBoardsOpen,
  } = useCanvasStore();

  const getCenter = () => {
    const cx = (window.innerWidth  / 2 - 88 - canvas.panX) / canvas.zoom;
    const cy = (window.innerHeight / 2      - canvas.panY) / canvas.zoom;
    return { x: cx - 110, y: cy - 80 };
  };

  const handleAdd = (type) => {
    const { x, y } = getCenter();
    addCard(type, x, y);
  };

  const isLocked = (id) => disabled && !(needsBoardCreation && id === "board");

  const btnClass = (id) => {
    const isEntry = needsBoardCreation && id === "board";
    return [
      "sidebar-btn",
      isLocked(id) ? "sidebar-btn--faded"           : "",
      isEntry      ? "sidebar-btn--create-highlight" : "",
    ].filter(Boolean).join(" ");
  };

  const handleMediaClick = (id) => {
    if (id === "draw")  return enterDrawMode();
    if (id === "line")  return enterLineMode();
    if (id === "image") return toggleMediaLibrary();
    handleAdd(id);
  };

  const tooltipProps = (label) => ({
    onMouseEnter: (event) => {
      const rect = event.currentTarget.getBoundingClientRect();
      setTooltip({ label, left: rect.right + 10, top: rect.top + rect.height / 2 });
    },
    onMouseLeave: () => setTooltip(null),
    onFocus: (event) => {
      const rect = event.currentTarget.getBoundingClientRect();
      setTooltip({ label, left: rect.right + 10, top: rect.top + rect.height / 2 });
    },
    onBlur: () => setTooltip(null),
  });

  return (
    <aside className="sidebar">
      <div className="sidebar-logo" title="Milanote">
        <FiGrid size={20} />
      </div>

      <span className={`sidebar-section-label${disabled ? " sidebar-label--faded" : ""}`}>Content</span>

      <div className="sidebar-group">
      {CONTENT_TOOLS.map(({ id, Icon, label }) => {
        const locked  = isLocked(id);
        const isEntry = needsBoardCreation && id === "board";
        return (
          <button
            key={id}
            className={btnClass(id)}
            draggable={!locked}
            onDragStart={locked ? undefined : (e) => e.dataTransfer.setData("card-type", id)}
            onClick={locked ? undefined : isEntry ? () => document.querySelector(".welcome-input")?.focus() : () => handleAdd(id)}
            title={isEntry ? "Create your first board" : label}
            {...tooltipProps(isEntry ? "Create your first board" : label)}
          >
            <Icon size={22} />
            <span className="sidebar-label">{label}</span>
            {isEntry && <span className="sidebar-btn__start-dot" />}
          </button>
        );
      })}
      </div>

      <div className={`sidebar-divider${disabled ? " sidebar-label--faded" : ""}`} />
      <span className={`sidebar-section-label${disabled ? " sidebar-label--faded" : ""}`}>Media</span>

      <div className="sidebar-group">
      {MEDIA_TOOLS.map(({ id, Icon, label }) => {
        const locked = isLocked(id);
        return (
          <button
            key={id}
            className={btnClass(id)}
            draggable={locked || id === "draw" || id === "line" ? false : true}
            onDragStart={locked || id === "draw" || id === "line" ? undefined : (e) => e.dataTransfer.setData("card-type", id)}
            onClick={locked ? undefined : () => handleMediaClick(id)}
            title={label}
            {...tooltipProps(label)}
          >
            <Icon size={22} />
            <span className="sidebar-label">{label}</span>
          </button>
        );
      })}

      <button
        className={isLocked("upload") ? "sidebar-btn sidebar-btn--faded" : "sidebar-btn"}
        onClick={isLocked("upload") ? undefined : toggleMediaLibrary}
        title="Open Media Library"
        {...tooltipProps("Open Media Library")}
      >
        <FiUpload size={22} />
        <span className="sidebar-label">Media</span>
      </button>

      <button
        className={`sidebar-btn${savedBoardsOpen ? " sidebar-btn--active" : ""}`}
        onClick={toggleSavedBoards}
        title="Open saved boards"
        {...tooltipProps("Open saved boards")}
      >
        <FiFolder size={22} />
        <span className="sidebar-label">Saved</span>
      </button>
      </div>

      <div className="sidebar-spacer" />
      <div className={`sidebar-divider${disabled ? " sidebar-label--faded" : ""}`} />
      <button
        className={`sidebar-btn sidebar-btn--trash${trashOpen ? " sidebar-btn--active" : ""}`}
        onClick={openTrash}
        title="Trash"
        {...tooltipProps("Trash")}
      >
        <FiTrash2 size={22} />
        <span className="sidebar-label">Trash</span>
      </button>

      {tooltip && (
        <div
          className="sidebar-tooltip"
          role="tooltip"
          style={{ left: tooltip.left, top: tooltip.top }}
        >
          {tooltip.label}
        </div>
      )}
    </aside>
  );
}
