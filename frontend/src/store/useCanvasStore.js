import { create } from 'zustand';
import axios from 'axios';

const API = '/api';

const viewSaveTimers = new Map();
const CANVAS_BG_TYPES = new Set(['white', 'dots', 'grid', 'custom']);

function normalizeCanvasBg(bg, fallback = { type: 'dots', color: '#f4f4f6' }) {
  const type = CANVAS_BG_TYPES.has(bg?.type) ? bg.type : fallback.type;
  const color = /^#[0-9a-fA-F]{6}$/.test(bg?.color || '')
    ? bg.color.toLowerCase()
    : fallback.color;
  return { type, color };
}

function saveBoardViewSoon(boardId, viewState) {
  if (!boardId) return;
  clearTimeout(viewSaveTimers.get(boardId));
  const timer = setTimeout(() => {
    axios.put(`${API}/boards/${boardId}`, { viewState }).catch((err) =>
      console.error('save board view error', err)
    );
    viewSaveTimers.delete(boardId);
  }, 350);
  viewSaveTimers.set(boardId, timer);
}

const DEFAULT_SIZES = {
  note:  { width: 220, height: 160 },
  link:  { width: 260, height: 210 },
  todo:  { width: 230, height: 240 },
  image: { width: 260, height: 200 },
  board: { width: 230, height: 170 },
  draw:  { width: 280, height: 200 },
  line:  { width: 240, height:  60 },
  video: { width: 280, height: 200 },
  audio: { width: 280, height: 200 },
  table: { width: 280, height: 200 },
};

const DEFAULT_CONTENT = {
  note:  { text: '', color: '#ffffff' },
  link:  { url: '', title: '', description: '', image: null, favicon: null, fetched: false },
  todo:  { title: 'To-do', items: [] },
  image: { src: null, caption: '' },
  line:  { shapeType: 'arrow', color: '#1a1a2e', weight: 2.5, label: '', fillColor: 'none',
           wx1: 0, wy1: 0, wx2: 200, wy2: 0, wcx: null, wcy: null,
           fromCardId: null, fromAnchor: null, toCardId: null, toAnchor: null },
  video: { src: null, caption: '', mimeType: null, originalName: null },
  audio: { src: null, caption: '', mimeType: null, originalName: null },
  board: { title: '' },
  draw:  { strokes: [], color: '#000000', size: 3 },
  table: { data: [], cols: 3, rows: 3 },
};

/* Helper: world-space position of a card anchor point */
function getAnchorPos(card, anchor) {
  switch (anchor) {
    case 'top':    return { wx: card.x + card.width / 2,  wy: card.y };
    case 'right':  return { wx: card.x + card.width,       wy: card.y + card.height / 2 };
    case 'bottom': return { wx: card.x + card.width / 2,  wy: card.y + card.height };
    case 'left':   return { wx: card.x,                    wy: card.y + card.height / 2 };
    default:       return { wx: card.x + card.width,       wy: card.y + card.height / 2 };
  }
}

const MAX_HISTORY = 50;

/* snapshot includes cards + canvasBg so both are undoable */
function snapshot(state) {
  return JSON.parse(JSON.stringify({ cards: state.cards, canvasBg: state.canvasBg }));
}

const useCanvasStore = create((set, get) => ({
  boardId: null,
  boardName: '',
  boardStack: [], /* [{boardId, boardName, canvas}] — navigation history */
  needsBoardCreation: false,
  cards: {},
  selectedIds: [],
  canvas: { zoom: 1, panX: 0, panY: 0 },
  canvasBg: { type: 'dots', color: '#f4f4f6' },
  history: [],
  historyIndex: -1,
  loading: false,
  showLayersPanel: false,
  isDrawMode: false,
  isLineMode: false,
  lineFrom: null,   /* { cardId, anchor, wx, wy } — card handle drag origin */
  lineTo:   null,   /* { wx, wy } — current mouse position during drag */
  error: null,
  mediaLibraryOpen: false,
  recentUploads: [],
  savedBoardsOpen: false,
  savedBoards: [],
  saveLogs: [],
  savedBoardsLoading: false,
  openComments: null,       /* { cardId, x, y } — position of the panel */
  commentCache: {},         /* { [cardId]: Comment[] } */
  commentCounts: {},        /* { [cardId]: number } */
  commentColors: {},        /* latest selected comment color by card */
  trashOpen: false,
  trashItems: [],
  trashLoading: false,
  saveStatus: 'idle',

  // ─── Board ────────────────────────────────────────────────────────────────

  createDefaultBoard: async () => {
    set({ loading: true, error: null });
    try {
      const res = await axios.post(`${API}/boards`, { name: 'My Board' });
      set({ boardId: res.data.id, boardName: res.data.name, loading: false });
    } catch {
      set({ loading: false, error: 'Failed to create board' });
    }
  },

  loadBoard: async (boardId) => {
    set({ loading: true, error: null, isDrawMode: false });
    try {
      const res = await axios.get(`${API}/boards/${boardId}`);
      const { cards: cardList, ...board } = res.data;
      const savedView = board.viewState || {};
      const cardsMap = {};
      (cardList || []).forEach((c) => { cardsMap[c.id] = c; });
      set({
        boardId: board.id,
        boardName: board.name,
        cards: cardsMap,
        canvas: {
          zoom: savedView.zoom ?? 1,
          panX: savedView.panX ?? 0,
          panY: savedView.panY ?? 0,
        },
        canvasBg: normalizeCanvasBg(savedView.canvasBg),
        selectedIds: [],
        history: [],
        historyIndex: -1,
        loading: false,
        savedBoardsOpen: false,
        mediaLibraryOpen: false,
        trashOpen: false,
      });
      axios.get(`${API}/comments/counts?board_id=${board.id}`).then((countsRes) => {
        const commentCounts = {};
        const commentColors = {};
        Object.entries(countsRes.data || {}).forEach(([cardId, meta]) => {
          commentCounts[cardId] = meta.count;
          commentColors[cardId] = meta.color;
        });
        set({ commentCounts, commentColors });
      }).catch((err) => console.error('load comment counts error', err));
    } catch {
      set({ loading: false, error: 'Failed to load board' });
    }
  },

  loadFirstBoard: async () => {
    set({ loading: true, error: null, boardStack: [] });
    try {
      const res = await axios.get(`${API}/boards`);
      if (res.data.length > 0) {
        /* API returns newest-first; the oldest board is always the user's root board */
        const root = res.data[res.data.length - 1];
        await get().loadBoard(root.id);
      } else {
        /* no boards yet — prompt user to create one */
        set({ loading: false, needsBoardCreation: true });
      }
    } catch {
      set({ loading: false, needsBoardCreation: true });
    }
  },

  /* Navigate into a Board card's linked sub-board (creates sub-board on first open) */
  navigateIntoBoard: async (cardId) => {
    const { boardId, boardName, canvas, cards } = get();
    const card = cards[cardId];
    if (!card) return;

    set({ loading: true });
    let linkedBoardId = card.content?.linkedBoardId;

    if (!linkedBoardId) {
      try {
        const res = await axios.post(`${API}/boards`, { name: card.content?.title || 'Board' });
        linkedBoardId = res.data.id;
        /* persist the link so next open goes to the same sub-board */
        await get().updateCard(cardId, { content: { ...card.content, linkedBoardId } });
      } catch (err) {
        console.error('navigateIntoBoard: create error', err);
        set({ loading: false });
        return;
      }
    }

    set((s) => ({
      boardStack: [...s.boardStack, { boardId, boardName, canvas: { ...s.canvas } }],
    }));

    await get().loadBoard(linkedBoardId);
  },

  /* Go back one level in the board navigation stack */
  navigateBack: async () => {
    const { boardStack } = get();
    if (!boardStack.length) return;
    const prev     = boardStack[boardStack.length - 1];
    const newStack = boardStack.slice(0, -1);
    set({ boardStack: newStack });
    await get().loadBoard(prev.boardId);
    set({ canvas: prev.canvas });
  },

  /* Move a card from the current board into a target board (e.g. drop note onto board card) */
  moveCardToBoard: async (cardId, targetBoardId) => {
    const { cards } = get();
    const card = cards[cardId];
    if (!card) return;

    set((s) => {
      const { [cardId]: _removed, ...rest } = s.cards;
      return { cards: rest, selectedIds: s.selectedIds.filter((id) => id !== cardId) };
    });

    try {
      await axios.delete(`${API}/cards/${cardId}`);
      await axios.post(`${API}/cards`, {
        boardId: targetBoardId,
        type: card.type,
        x: card.x,
        y: card.y,
        width: card.width,
        height: card.height,
        content: card.content,
        zIndex: card.zIndex,
      });
    } catch (err) {
      console.error('moveCardToBoard error', err);
    }
  },

  createNamedBoard: async (name) => {
    set({ loading: true, error: null });
    try {
      const res = await axios.post(`${API}/boards`, { name: name.trim() || 'My Board' });
      set({ boardId: res.data.id, boardName: res.data.name, needsBoardCreation: false, loading: false });
    } catch {
      set({ loading: false, error: 'Failed to create board' });
    }
  },

  renameBoardName: async (name) => {
    const { boardId } = get();
    if (!boardId || !name.trim()) return;
    set({ boardName: name.trim() });
    try { await axios.put(`${API}/boards/${boardId}`, { name: name.trim() }); }
    catch (err) { console.error('rename error', err); }
  },

  saveBoard: async () => {
    const { boardId, boardName, canvas, canvasBg, cards, saveStatus } = get();
    if (!boardId || saveStatus === 'saving') return;
    set({ saveStatus: 'saving' });
    try {
      await axios.put(`${API}/boards/${boardId}/save`, {
        name: boardName,
        viewState: { ...canvas, canvasBg },
        cards: Object.values(cards),
      });
      set({ saveStatus: 'saved' });
      setTimeout(() => {
        if (get().saveStatus === 'saved') set({ saveStatus: 'idle' });
      }, 2500);
    } catch (err) {
      console.error('save board error', err);
      set({ saveStatus: 'error' });
    }
  },

  // ─── Comments ─────────────────────────────────────────────────────────────

  openCommentsPanel: async (cardId, x, y, cardWidth = 0) => {
    set({ openComments: { cardId, x, y, cardWidth } });
    try {
      const res = await axios.get(`${API}/comments?card_id=${cardId}`);
      set((s) => ({
        commentCache: { ...s.commentCache, [cardId]: res.data },
        commentCounts: { ...s.commentCounts, [cardId]: res.data.length },
      }));
    } catch (err) {
      console.error('openCommentsPanel fetch error', err);
    }
  },

  closeCommentsPanel: () => set({ openComments: null }),

  addComment: async (cardId, text, color = '#6366f1') => {
    try {
      const res = await axios.post(`${API}/comments`, { cardId, text, color });
      set((s) => {
        const prev = s.commentCache[cardId] || [];
        const next = [...prev, res.data];
        return {
          commentCache: { ...s.commentCache, [cardId]: next },
          commentCounts: { ...s.commentCounts, [cardId]: next.length },
          commentColors: {
            ...s.commentColors,
            [cardId]: res.data.color && res.data.color !== '#ffffff'
              ? res.data.color
              : (s.commentColors[cardId] || '#2563eb'),
          },
        };
      });
      return true;
    } catch (err) {
      console.error('addComment error', err);
      return false;
    }
  },

  deleteComment: async (cardId, commentId) => {
    try {
      await axios.delete(`${API}/comments/${commentId}`);
      set((s) => {
        const next = (s.commentCache[cardId] || []).filter((c) => c.id !== commentId);
        return {
          commentCache: { ...s.commentCache, [cardId]: next },
          commentCounts: { ...s.commentCounts, [cardId]: next.length },
          commentColors: {
            ...s.commentColors,
            [cardId]: [...next].reverse().find((comment) => comment.color && comment.color !== '#ffffff')?.color || '#2563eb',
          },
        };
      });
    } catch (err) {
      console.error('deleteComment error', err);
    }
  },

  updateComment: async (cardId, commentId, text) => {
    try {
      const res = await axios.put(`${API}/comments/${commentId}`, { text });
      set((s) => ({
        commentCache: {
          ...s.commentCache,
          [cardId]: (s.commentCache[cardId] || []).map((comment) =>
            comment.id === commentId ? res.data : comment
          ),
        },
      }));
      return true;
    } catch (err) {
      console.error('updateComment error', err);
      return false;
    }
  },

  updateCommentColor: async (cardId, commentId, color) => {
    try {
      const res = await axios.put(`${API}/comments/${commentId}`, { color });
      set((s) => ({
        commentCache: {
          ...s.commentCache,
          [cardId]: (s.commentCache[cardId] || []).map((comment) =>
            comment.id === commentId ? res.data : comment
          ),
        },
        commentColors: { ...s.commentColors, [cardId]: color },
      }));
      return true;
    } catch (err) {
      console.error('updateCommentColor error', err);
      return false;
    }
  },

  // ─── Media Library ────────────────────────────────────────────────────────

  toggleMediaLibrary: () => set((s) => ({
    mediaLibraryOpen: !s.mediaLibraryOpen,
    savedBoardsOpen: false,
  })),
  closeMediaLibrary: () => set({ mediaLibraryOpen: false }),

  fetchUploads: async () => {
    try {
      const res = await axios.get(`${API}/uploads`);
      set({ recentUploads: res.data });
    } catch (err) {
      console.error('fetchUploads error', err);
    }
  },

  addUploadToCanvas: (upload) => {
    const { canvas, addCard } = get();
    const cx = (window.innerWidth / 2 - 88 - canvas.panX) / canvas.zoom;
    const cy = (window.innerHeight / 2 - canvas.panY) / canvas.zoom;
    addCard('image', cx - 130, cy - 100, {
      src: upload.url,
      caption: upload.originalName || '',
      mimeType: upload.mimeType,
      originalName: upload.originalName,
    });
  },

  deleteUpload: async (id) => {
    try {
      await axios.delete(`${API}/uploads/${id}`);
      set((s) => ({ recentUploads: s.recentUploads.filter((u) => u.id !== id) }));
    } catch (err) {
      console.error('deleteUpload error', err);
    }
  },

  // ─── Saved boards ────────────────────────────────────────────────────────

  toggleSavedBoards: async () => {
    if (get().savedBoardsOpen) {
      set({ savedBoardsOpen: false });
      return;
    }

    set({ savedBoardsOpen: true, savedBoardsLoading: true, mediaLibraryOpen: false });
    try {
      const [boardsRes, logsRes] = await Promise.all([
        axios.get(`${API}/boards`),
        axios.get(`${API}/boards/save-logs`),
      ]);
      const savedBoards = [...boardsRes.data].sort(
        (a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)
      );
      set({ savedBoards, saveLogs: logsRes.data, savedBoardsLoading: false });
    } catch (err) {
      console.error('fetch saved boards error', err);
      set({ savedBoardsLoading: false });
    }
  },

  closeSavedBoards: () => set({ savedBoardsOpen: false }),

  // Trash
  openTrash: async () => {
    set({ trashOpen: true, trashLoading: true });
    try {
      const res = await axios.get(`${API}/trash`);
      set({ trashItems: res.data, trashLoading: false });
    } catch (err) {
      console.error('openTrash error', err);
      set({ trashLoading: false });
    }
  },

  closeTrash: () => set({ trashOpen: false }),

  restoreTrashItem: async (id) => {
    try {
      const res = await axios.post(`${API}/trash/${id}/restore`);
      set((s) => ({
        trashItems: s.trashItems.filter((item) => item.id !== id),
        cards: res.data.boardId === s.boardId
          ? { ...s.cards, [res.data.id]: res.data }
          : s.cards,
      }));
    } catch (err) {
      console.error('restoreTrashItem error', err);
    }
  },

  permanentlyDeleteTrashItem: async (id) => {
    try {
      await axios.delete(`${API}/trash/${id}`);
      set((s) => ({ trashItems: s.trashItems.filter((item) => item.id !== id) }));
    } catch (err) {
      console.error('permanentlyDeleteTrashItem error', err);
    }
  },

  emptyTrash: async () => {
    try {
      await axios.delete(`${API}/trash`);
      set({ trashItems: [] });
    } catch (err) {
      console.error('emptyTrash error', err);
    }
  },

  // ─── Cards ────────────────────────────────────────────────────────────────

  addCard: async (type, x, y, extraContent = {}) => {
    const { boardId, cards } = get();
    if (!boardId) return;
    get().pushHistory();
    const { _width, _height, ...contentRest } = extraContent;
    const baseSize = DEFAULT_SIZES[type];
    const payload = {
      boardId,
      type,
      x: x ?? 200,
      y: y ?? 200,
      width:  _width  ?? baseSize.width,
      height: _height ?? baseSize.height,
      content: { ...DEFAULT_CONTENT[type], ...contentRest },
      zIndex: Object.keys(cards).length + 1,
    };
    try {
      const res = await axios.post(`${API}/cards`, payload);
      set((s) => ({ cards: { ...s.cards, [res.data.id]: res.data } }));
    } catch (err) {
      console.error('addCard error', err);
    }
  },

  updateCard: async (id, changes) => {
    set((s) => ({ cards: { ...s.cards, [id]: { ...s.cards[id], ...changes } } }));
    try {
      await axios.put(`${API}/cards/${id}`, changes);
    } catch (err) {
      console.error('updateCard error', err);
    }
  },

  /* Local-only patch — no API call. Used during drag for performance. */
  patchCardLocal: (id, changes) => {
    set((s) => ({ cards: { ...s.cards, [id]: { ...s.cards[id], ...changes } } }));
  },

  /* moveCard is separate so drags push their own history entry */
  moveCard: async (id, x, y) => {
    get().pushHistory();
    set((s) => ({ cards: { ...s.cards, [id]: { ...s.cards[id], x, y } } }));
    try {
      await axios.put(`${API}/cards/${id}`, { x, y });
    } catch (err) {
      console.error('moveCard error', err);
    }
    /* update any line cards connected to this card */
    const state = get();
    const movedCard = state.cards[id];
    if (!movedCard) return;
    Object.values(state.cards).forEach((card) => {
      if (card.type !== 'line') return;
      const c = card.content || {};
      let updated = { ...c };
      let changed = false;
      if (c.fromCardId === id) {
        const p = getAnchorPos(movedCard, c.fromAnchor);
        updated = { ...updated, wx1: p.wx, wy1: p.wy };
        changed = true;
      }
      if (c.toCardId === id) {
        const p = getAnchorPos(movedCard, c.toAnchor);
        updated = { ...updated, wx2: p.wx, wy2: p.wy };
        changed = true;
      }
      if (changed) {
        set((s) => ({
          cards: { ...s.cards, [card.id]: { ...s.cards[card.id], content: updated } },
        }));
        axios.put(`${API}/cards/${card.id}`, { content: updated }).catch(console.error);
      }
    });
  },

  /* ─── Line-from-card drag ──────────────────────────────────────────────── */

  startLineFrom: (cardId, anchor, wx, wy) =>
    set({ lineFrom: { cardId, anchor, wx, wy }, lineTo: { wx, wy } }),

  updateLineTo: (wx, wy) => {
    if (!get().lineFrom) return;
    set({ lineTo: { wx, wy } });
  },

  endLineFrom: (wx2, wy2) => {
    const { lineFrom, cards } = get();
    if (!lineFrom) return;
    const wx1 = lineFrom.wx, wy1 = lineFrom.wy;
    if (Math.hypot(wx2 - wx1, wy2 - wy1) < 8) {
      set({ lineFrom: null, lineTo: null });
      return;
    }
    /* snap endpoint to nearest card anchor if mouse is over one */
    let toCardId = null, toAnchor = null;
    for (const card of Object.values(cards)) {
      if (card.type === 'line' || card.id === lineFrom.cardId) continue;
      if (wx2 >= card.x - 12 && wx2 <= card.x + card.width + 12 &&
          wy2 >= card.y - 12 && wy2 <= card.y + card.height + 12) {
        toCardId = card.id;
        const anchors = {
          top:    { wx: card.x + card.width / 2,  wy: card.y },
          right:  { wx: card.x + card.width,       wy: card.y + card.height / 2 },
          bottom: { wx: card.x + card.width / 2,  wy: card.y + card.height },
          left:   { wx: card.x,                    wy: card.y + card.height / 2 },
        };
        let best = Infinity;
        for (const [name, pos] of Object.entries(anchors)) {
          const d = Math.hypot(wx2 - pos.wx, wy2 - pos.wy);
          if (d < best) { best = d; toAnchor = name; wx2 = pos.wx; wy2 = pos.wy; }
        }
        break;
      }
    }
    const PAD = 20;
    get().addCard('line', Math.min(wx1, wx2) - PAD, Math.min(wy1, wy2) - PAD, {
      shapeType: 'arrow', color: '#1a1a2e', weight: 2.5, label: '', fillColor: 'none',
      wx1, wy1, wx2, wy2, wcx: null, wcy: null,
      fromCardId: lineFrom.cardId, fromAnchor: lineFrom.anchor,
      toCardId, toAnchor,
      _width:  Math.max(Math.abs(wx2 - wx1) + PAD * 2, 60),
      _height: Math.max(Math.abs(wy2 - wy1) + PAD * 2, 60),
    });
    set({ lineFrom: null, lineTo: null });
  },

  cancelLineFrom: () => set({ lineFrom: null, lineTo: null }),

  /* resizeCard pushes history so resizes are undoable */
  resizeCard: async (id, width, height) => {
    get().pushHistory();
    set((s) => ({ cards: { ...s.cards, [id]: { ...s.cards[id], width, height } } }));
    try {
      await axios.put(`${API}/cards/${id}`, { width, height });
    } catch (err) {
      console.error('resizeCard error', err);
    }
  },

  deleteCard: async (id) => {
    get().pushHistory();
    set((s) => {
      const { [id]: _, ...rest } = s.cards;
      return { cards: rest, selectedIds: s.selectedIds.filter((sid) => sid !== id) };
    });
    try {
      await axios.delete(`${API}/cards/${id}`);
    } catch (err) {
      console.error('deleteCard error', err);
    }
  },

  deleteSelected: async () => {
    const { selectedIds, cards } = get();
    if (!selectedIds.length) return;
    const selected = new Set(selectedIds);
    const removedCards = Object.fromEntries(
      selectedIds.filter((id) => cards[id]).map((id) => [id, cards[id]])
    );

    get().pushHistory();
    set((s) => ({
      cards: Object.fromEntries(Object.entries(s.cards).filter(([id]) => !selected.has(id))),
      selectedIds: [],
    }));

    const results = await Promise.allSettled(
      selectedIds.map((id) => axios.delete(`${API}/cards/${id}`))
    );
    const failedIds = selectedIds.filter((_, index) => results[index].status === 'rejected');
    if (failedIds.length) {
      set((s) => ({
        cards: {
          ...s.cards,
          ...Object.fromEntries(failedIds.map((id) => [id, removedCards[id]]).filter(([, card]) => card)),
        },
        selectedIds: failedIds,
      }));
      console.error(`Failed to delete ${failedIds.length} selected card(s)`);
    }
  },

  duplicateSelected: async () => {
    const { selectedIds, cards } = get();
    for (const id of selectedIds) {
      const card = cards[id];
      if (!card) continue;
      await get().addCard(card.type, card.x + 24, card.y + 24, card.content);
    }
  },

  // ─── Selection ────────────────────────────────────────────────────────────

  selectCard: (id, multi = false) => {
    set((s) => ({
      selectedIds: multi
        ? s.selectedIds.includes(id)
          ? s.selectedIds.filter((sid) => sid !== id)
          : [...s.selectedIds, id]
        : [id],
    }));
  },

  setSelection: (ids) => set({ selectedIds: [...new Set(ids)] }),

  selectAll: () => set((s) => ({ selectedIds: Object.keys(s.cards) })),

  clearSelection: () => set({ selectedIds: [] }),

  // ─── Canvas transform ─────────────────────────────────────────────────────

  setZoom: (zoom) => {
    const nextZoom = Math.max(0.1, Math.min(3, zoom));
    set((s) => ({ canvas: { ...s.canvas, zoom: nextZoom } }));
    const state = get();
    saveBoardViewSoon(state.boardId, { ...state.canvas, canvasBg: state.canvasBg });
  },

  setPan: (panX, panY) => {
    set((s) => ({ canvas: { ...s.canvas, panX, panY } }));
    const state = get();
    saveBoardViewSoon(state.boardId, { ...state.canvas, canvasBg: state.canvasBg });
  },

  resetView: () => {
    set({ canvas: { zoom: 1, panX: 0, panY: 0 } });
    const state = get();
    saveBoardViewSoon(state.boardId, { ...state.canvas, canvasBg: state.canvasBg });
  },

  // ─── Canvas background ────────────────────────────────────────────────────

  setCanvasBg: (bg) => {
    get().pushHistory();
    const nextBg = normalizeCanvasBg(bg, get().canvasBg);
    set({ canvasBg: nextBg });
    const state = get();
    saveBoardViewSoon(state.boardId, { ...state.canvas, canvasBg: state.canvasBg });
  },

  // ─── Layers panel ─────────────────────────────────────────────────────────

  toggleLayersPanel: () => set((s) => ({ showLayersPanel: !s.showLayersPanel })),

  // ─── Draw mode ────────────────────────────────────────────────────────────

  enterDrawMode: () => set({ isDrawMode: true, isLineMode: false, selectedIds: [] }),
  exitDrawMode:  () => set({ isDrawMode: false }),

  enterLineMode: () => set({ isLineMode: true, isDrawMode: false, selectedIds: [] }),
  exitLineMode:  () => set({ isLineMode: false }),

  // ─── Undo / Redo ──────────────────────────────────────────────────────────

  pushHistory: () => {
    const state = get();
    const snap = snapshot(state);
    const trimmed = state.history.slice(0, state.historyIndex + 1);
    const next = [...trimmed, snap].slice(-MAX_HISTORY);
    set({ history: next, historyIndex: next.length - 1 });
  },

  undo: () => {
    const { history, historyIndex } = get();
    if (historyIndex <= 0) return;
    const prev = historyIndex - 1;
    const { cards, canvasBg } = JSON.parse(JSON.stringify(history[prev]));
    set({ cards, canvasBg: normalizeCanvasBg(canvasBg), historyIndex: prev });
    const state = get();
    saveBoardViewSoon(state.boardId, { ...state.canvas, canvasBg: state.canvasBg });
  },

  redo: () => {
    const { history, historyIndex } = get();
    if (historyIndex >= history.length - 1) return;
    const next = historyIndex + 1;
    const { cards, canvasBg } = JSON.parse(JSON.stringify(history[next]));
    set({ cards, canvasBg: normalizeCanvasBg(canvasBg), historyIndex: next });
    const state = get();
    saveBoardViewSoon(state.boardId, { ...state.canvas, canvasBg: state.canvasBg });
  },
}));

export default useCanvasStore;
