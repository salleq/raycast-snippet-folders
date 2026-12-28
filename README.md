# Snippet Folders

A Raycast extension (macOS) for hierarchical snippets. Snippets are plain files in folders, and the last opened folder is remembered.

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

| Key | Action |
| --- | --- |
| `↵` | Open folder / paste snippet (or copy it, see below) |
| `⌘C` | Copy to clipboard |
| `⌘E` | Edit file |
| `⌘N` | New snippet |
| `⌘⇧N` | New folder |
| `⌘F` | Search all folders / current folder only |
| `⌘←` | Up one folder |
| `⌘⇧M` | Move to folder |
| `⌃X` | Delete (moves to Trash) |

To make `↵` copy the snippet instead of pasting it, change **Enter Key Action** in the extension's preferences.

## Placeholders

| Placeholder | Replaced with |
| --- | --- |
| `{clipboard}` | Clipboard text |
| `{date}` | Short date in your macOS format |
| `{isodate}` | ISO date, e.g. 2026-12-24 |
| `{time}` | Short time in your macOS format |
| `{datetime}` | Short date and time in your macOS format |
| `{day}` | Weekday name |
| `{uuid}` | Random UUID |

`{date}`, `{time}`, `{datetime}` and `{day}` follow macOS Language & Region settings.

## License

[MIT](LICENSE)
