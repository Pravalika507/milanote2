import { useCallback, useRef } from 'react';

export function useDrag({ onDragEnd, onDragStart, zoom = 1 }) {
  const dragging = useRef(false);

  const handleMouseDown = useCallback(
    (e, id, initialX, initialY) => {
      if (e.button !== 0) return;
      e.stopPropagation();
      e.preventDefault();

      const startX = e.clientX;
      const startY = e.clientY;
      let currentX = initialX;
      let currentY = initialY;
      let hasMoved = false;

      const el = document.getElementById(`card-${id}`);

      const onMove = (ev) => {
        const dx = (ev.clientX - startX) / zoom;
        const dy = (ev.clientY - startY) / zoom;

        // Only start dragging after 3px threshold (prevents accidental drags)
        if (!hasMoved && Math.abs(dx) < 3 && Math.abs(dy) < 3) return;

        if (!hasMoved) {
          hasMoved = true;
          dragging.current = true;
          if (onDragStart) onDragStart(id);
          if (el) {
            el.style.transition = 'none';
            el.style.opacity = '0.85';
            el.style.zIndex = '9999';
            el.style.cursor = 'grabbing';
          }
        }

        currentX = initialX + dx;
        currentY = initialY + dy;

        if (el) {
          el.style.left = `${currentX}px`;
          el.style.top = `${currentY}px`;
        }
      };

      const onUp = () => {
        document.removeEventListener('mousemove', onMove);
        document.removeEventListener('mouseup', onUp);

        if (el) {
          el.style.opacity = '';
          el.style.cursor = '';
          el.style.zIndex = '';
        }

        dragging.current = false;

        if (hasMoved) {
          onDragEnd(id, currentX, currentY);
        }
      };

      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp);
    },
    [zoom, onDragEnd, onDragStart]
  );

  return { handleMouseDown, isDragging: dragging };
}

export function useResize({ onResizeEnd, zoom = 1 }) {
  const handleResizeMouseDown = useCallback(
    (e, id, initialW, initialH) => {
      e.stopPropagation();
      e.preventDefault();

      const startX = e.clientX;
      const startY = e.clientY;
      let currentW = initialW;
      let currentH = initialH;

      const el = document.getElementById(`card-${id}`);
      if (el) el.style.transition = 'none';

      const onMove = (ev) => {
        const dx = (ev.clientX - startX) / zoom;
        const dy = (ev.clientY - startY) / zoom;
        currentW = Math.max(140, initialW + dx);
        currentH = Math.max(90, initialH + dy);

        if (el) {
          el.style.width = `${currentW}px`;
          el.style.height = `${currentH}px`;
        }
      };

      const onUp = () => {
        document.removeEventListener('mousemove', onMove);
        document.removeEventListener('mouseup', onUp);
        if (el) el.style.transition = '';
        onResizeEnd(id, currentW, currentH);
      };

      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp);
    },
    [zoom, onResizeEnd]
  );

  return { handleResizeMouseDown };
}
