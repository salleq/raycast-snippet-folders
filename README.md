# Snippet Folders

A Raycast extension (macOS and Windows) for hierarchical snippets. Snippets are plain files in folders, and the last opened folder is remembered.

## Installation

Requires Raycast and Node.js.

```sh
git clone https://github.com/salleq/raycast-snippet-folders.git
cd raycast-snippet-folders
npm install
npm run dev
```

`npm run dev` adds the extension to Raycast in development mode. Open the **Browse Snippets** command.

## Where snippets live

`~/Snippets` by default (created if missing). You can change the path in the extension's preferences.

- New snippets are saved as `.txt` files.
- `.html` snippets are pasted with formatting. The preview is approximate.
- Files starting with a dot are hidden.

## Keyboard shortcuts

| macOS | Windows | Action |
| --- | --- | --- |
| `↵` | `Enter` | Open folder / paste snippet (or copy it, see below) |
| `⌘C` | `Ctrl+C` | Copy to clipboard |
| `⌘E` | `Ctrl+E` | Edit file |
| `⌘N` | `Ctrl+N` | New snippet |
| `⌘⇧N` | `Ctrl+Shift+N` | New folder |
| `⌘F` | `Ctrl+F` | Search all folders / current folder only |
| `⌘←` | `Alt+←` | Up one folder |
| `⌘⇧M` | `Ctrl+Shift+M` | Move to folder |
| `⌃X` | `Ctrl+D` | Delete (moves to Trash / Recycle Bin) |

To make `↵` / `Enter` copy the snippet instead of pasting it, change **Enter Key Action** in the extension's preferences.

## Placeholders

| Placeholder | Replaced with |
| --- | --- |
| `{clipboard}` | Clipboard text |
| `{date}` | Short date in your system format |
| `{isodate}` | ISO date, e.g. 2026-12-24 |
| `{time}` | Short time in your system format |
| `{datetime}` | Short date and time in your system format |
| `{day}` | Weekday name |
| `{uuid}` | Random UUID |

`{date}`, `{time}`, `{datetime}` and `{day}` follow Language & Region settings on macOS and the regional format on Windows.

## License

[MIT](LICENSE)
