# Dashboard Component Format

This project supports a structured widget catalog on the dashboard.

## 1) Widget Catalog Format

Add a new widget entry in `src/renderer/src/pages/Home.tsx` by appending to `WIDGETS`:

```ts
{
  type: 'your_widget_type',
  title: 'Display Name',
  description: 'What it does'
}
```

Then render it inside the `enabledWidgets.includes('your_widget_type')` section.

## 2) Agent Task Update Format

Task view supports agent-driven JSON updates via the `Agent` button.

Payload format:

```json
{
  "source": "codex-agent",
  "updatedAt": "2026-02-12T10:00:00.000Z",
  "tasks": [
    {
      "id": "task-sync-1",
      "title": "Update weekly status",
      "status": "doing",
      "detail": "Synced from agent"
    }
  ]
}
```

Allowed task status values:

- `todo`
- `doing`
- `blocked`
- `done`

## 3) Fixed Markdown Directory

Markdown files are managed in:

- `%USERPROFILE%\\Documents\\NewMD\\notes`

The renderer gets this path through:

- IPC: `note:getDirectory`
- Preload API: `window.electronAPI.getNotesDirectory()`

## 4) Realtime Save Behavior

Markdown in dashboard auto-saves on:

- debounce (~800ms after changes)
- interval (every 15s if dirty)

Manual pop-out editor and dashboard editor share the same file directory.
