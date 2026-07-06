import { useState } from 'react';
import CardShell from './CardShell';
import useCanvasStore from '../../store/useCanvasStore';

const DEFAULT_ROWS = 3;
const DEFAULT_COLS = 3;

function makeGrid(rows, cols) {
  return Array.from({ length: rows }, () => Array(cols).fill(''));
}

export default function TableCard({ card, isSelected, zoom }) {
  const { updateCard } = useCanvasStore();
  const content = card.content || {};
  const rows = content.rows || DEFAULT_ROWS;
  const cols = content.cols || DEFAULT_COLS;
  const data = content.data || makeGrid(rows, cols);

  const setCell = (r, c, val) => {
    const next = data.map((row, ri) =>
      row.map((cell, ci) => (ri === r && ci === c ? val : cell))
    );
    updateCard(card.id, { content: { ...content, data: next } });
  };

  const addRow = () => {
    const next = [...data, Array(cols).fill('')];
    updateCard(card.id, { content: { ...content, data: next, rows: rows + 1 } });
  };

  const addCol = () => {
    const next = data.map((row) => [...row, '']);
    updateCard(card.id, { content: { ...content, data: next, cols: cols + 1 } });
  };

  return (
    <CardShell card={card} isSelected={isSelected} zoom={zoom} noPad>
      <div className="table-card" onMouseDown={(e) => e.stopPropagation()}>
        <div className="table-scroll">
          <table className="table-grid">
            <tbody>
              {data.map((row, ri) => (
                <tr key={ri}>
                  {row.map((cell, ci) => (
                    <td key={ci} className={ri === 0 ? 'table-cell table-cell--header' : 'table-cell'}>
                      <input
                        className="table-input"
                        value={cell}
                        onChange={(e) => setCell(ri, ci, e.target.value)}
                        placeholder={ri === 0 ? `Col ${ci + 1}` : ''}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="table-actions">
          <button className="table-add-btn" onClick={addRow}>+ Row</button>
          <button className="table-add-btn" onClick={addCol}>+ Col</button>
        </div>
      </div>
    </CardShell>
  );
}
