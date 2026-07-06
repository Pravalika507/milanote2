# Milanote Canvas Clone

Infinite canvas app — React + Express + Prisma + PostgreSQL.

## Folder Structure

```
Milanote Project/
├── frontend/          React + Vite (port 5173)
├── backend/           Express + Prisma (port 5000)
└── package.json       Root scripts
```

## Setup

### 1. Install dependencies
```bash
npm run install:all
```

### 2. Create PostgreSQL database
```sql
CREATE DATABASE milanote_db;
```

### 3. Push Prisma schema to DB
```bash
npm run db:push
```

### 4. Run the app
```bash
npm run dev
```

Open http://localhost:5173

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| Delete / Backspace | Delete selected cards |
| Ctrl+Z | Undo |
| Ctrl+Y | Redo |
| L | Toggle Layers panel |
| Escape | Deselect all |
| Alt + drag | Pan canvas |
| Scroll wheel | Zoom in/out |

## Card Types

- **Note** — Sticky note with text + color picker
- **Link** — URL preview card (fetches OG metadata)
- **To-do** — Checklist with progress bar
- **Image** — Upload or drop an image
- **Board** — Sub-board card (nested boards)
