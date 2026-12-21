# Snippet Folders

A Raycast extension (macOS) for hierarchical snippets. Snippets are plain files in folders, and the last opened folder is remembered.

The extension's UI is in Finnish.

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
| `↵` | Open folder / paste snippet |
| `⌘C` | Copy to clipboard |
| `⌘E` | Edit file |
| `⌘N` | New snippet |
| `⌘⇧N` | New folder |
| `⌘F` | Search all folders / current folder only |
| `⌘←` | Up one folder |
| `⌘⇧M` | Move to folder |
| `⌃X` | Delete (moves to Trash) |

## Placeholders

| Placeholder | Replaced with |
| --- | --- |
| `{clipboard}` | Clipboard text |
| `{date}` | Date, e.g. 24.12.2026 |
| `{isodate}` | Date, e.g. 2026-12-24 |
| `{time}` | Time, e.g. 14:05 |
| `{datetime}` | Date and time |
| `{day}` | Weekday name in Finnish |
| `{uuid}` | Random UUID |

## License

[MIT](LICENSE)
