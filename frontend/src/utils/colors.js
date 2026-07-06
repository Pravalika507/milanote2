export const COLOR_PALETTE = [
  { hex: '#FFEBEE', label: 'Red 50',         text: '#b71c1c' },
  { hex: '#FCE4EC', label: 'Pink 50',        text: '#880e4f' },
  { hex: '#F3E5F5', label: 'Purple 50',      text: '#4a148c' },
  { hex: '#EDE7F6', label: 'Deep Purple 50', text: '#311b92' },
  { hex: '#E8EAF6', label: 'Indigo 50',      text: '#1a237e' },
  { hex: '#E3F2FD', label: 'Blue 50',        text: '#0d47a1' },
  { hex: '#E1F5FE', label: 'Light Blue 50',  text: '#01579b' },
  { hex: '#E0F7FA', label: 'Cyan 50',        text: '#006064' },
  { hex: '#E0F2F1', label: 'Teal 50',        text: '#004d40' },
  { hex: '#E8F5E9', label: 'Green 50',       text: '#1b5e20' },
  { hex: '#F1F8E9', label: 'Light Green 50', text: '#33691e' },
  { hex: '#F9FBE7', label: 'Lime 50',        text: '#827717' },
  { hex: '#FFFDE7', label: 'Yellow 50',      text: '#f57f17' },
  { hex: '#FFF8E1', label: 'Amber 50',       text: '#ff6f00' },
  { hex: '#FFF3E0', label: 'Orange 50',      text: '#e65100' },
  { hex: '#FBE9E7', label: 'Deep Orange 50', text: '#bf360c' },
  { hex: '#EFEBE9', label: 'Brown 50',       text: '#3e2723' },
  { hex: '#FAFAFA', label: 'Grey 50',        text: '#212121' },
  { hex: '#FFCDD2', label: 'Red 100',        text: '#b71c1c' },
  { hex: '#F8BBD0', label: 'Pink 100',       text: '#880e4f' },
  { hex: '#CE93D8', label: 'Purple 200',     text: '#4a148c' },
  { hex: '#90CAF9', label: 'Blue 200',       text: '#0d47a1' },
  { hex: '#A5D6A7', label: 'Green 200',      text: '#1b5e20' },
  { hex: '#FFE082', label: 'Amber 200',      text: '#ff6f00' },
  { hex: '#EF5350', label: 'Red 400',        text: '#ffffff' },
  { hex: '#EC407A', label: 'Pink 400',       text: '#ffffff' },
  { hex: '#AB47BC', label: 'Purple 400',     text: '#ffffff' },
  { hex: '#42A5F5', label: 'Blue 400',       text: '#ffffff' },
  { hex: '#66BB6A', label: 'Green 400',      text: '#ffffff' },
  { hex: '#FFA726', label: 'Orange 400',     text: '#ffffff' },
];

export function getTextColor(hex) {
  if (!hex) return '#1e293b';
  const h = hex.replace('#', '').toLowerCase();
  if (h === 'ffffff' || h === 'fff') return '#1e293b';
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  const luminance = (r * 299 + g * 587 + b * 114) / 1000;
  return luminance > 155 ? '#1e293b' : '#ffffff';
}
