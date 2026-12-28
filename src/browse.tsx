import {
  Action,
  ActionPanel,
  Alert,
  Clipboard,
  Form,
  Icon,
  Keyboard,
  List,
  LocalStorage,
  Toast,
  closeMainWindow,
  confirmAlert,
  getPreferenceValues,
  popToRoot,
  showToast,
  trash,
  useNavigation,
} from "@raycast/api";
import { useCallback, useEffect, useState } from "react";
import { execFileSync } from "child_process";
import fs from "fs";
import os from "os";
import path from "path";

const LAST_DIR_KEY = "lastDir";
const IS_WINDOWS = process.platform === "win32";

type Keys = { modifiers: Keyboard.KeyModifier[]; key: Keyboard.KeyEquivalent };
const keys = (macOS: Keys, Windows: Keys): Keyboard.Shortcut => ({ macOS, Windows });

const SHORTCUTS = {
  copy: keys({ modifiers: ["cmd"], key: "c" }, { modifiers: ["ctrl"], key: "c" }),
  edit: Keyboard.Shortcut.Common.Edit,
  newSnippet: Keyboard.Shortcut.Common.New,
  newFolder: keys({ modifiers: ["cmd", "shift"], key: "n" }, { modifiers: ["ctrl", "shift"], key: "n" }),
  scope: keys({ modifiers: ["cmd"], key: "f" }, { modifiers: ["ctrl"], key: "f" }),
  // Ctrl+Left moves the text cursor by word on Windows
  up: keys({ modifiers: ["cmd"], key: "arrowLeft" }, { modifiers: ["alt"], key: "arrowLeft" }),
  move: keys({ modifiers: ["cmd", "shift"], key: "m" }, { modifiers: ["ctrl", "shift"], key: "m" }),
  remove: Keyboard.Shortcut.Common.Remove,
};

function expand(p: string) {
  return p.startsWith("~") ? path.join(os.homedir(), p.slice(1)) : p;
}

const prefs = getPreferenceValues<{ rootDir?: string; primaryAction?: "paste" | "copy" }>();
const ROOT = path.resolve(expand(prefs.rootDir?.trim() || "~/Snippets"));

// Path relative to the snippet folder, for display. Always uses forward slashes.
function displayPath(p: string) {
  return path.relative(ROOT, p).split(path.sep).join("/");
}

type Entry = { name: string; full: string; isDir: boolean };

function isInsideRoot(p: string) {
  const rel = path.relative(ROOT, p);
  return rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
}

function readDir(dir: string): Entry[] {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((d) => !d.name.startsWith("."))
    .map((d) => ({ name: d.name, full: path.join(dir, d.name), isDir: d.isDirectory() }))
    .sort((a, b) => Number(b.isDir) - Number(a.isDir) || a.name.localeCompare(b.name, "fi"));
}

function readTree(dir: string, out: Entry[] = []): Entry[] {
  for (const e of readDir(dir)) {
    if (e.isDir) readTree(e.full, out);
    else out.push(e);
  }
  return out;
}

function listFolders(dir: string, out: string[] = []): string[] {
  out.push(dir);
  for (const e of readDir(dir)) if (e.isDir) listFolders(e.full, out);
  return out;
}

function MoveForm({ entry, onDone }: { entry: Entry; onDone: () => void }) {
  const { pop } = useNavigation();
  const folders = listFolders(ROOT).filter(
    (f) => f !== path.dirname(entry.full) && !(entry.isDir && (f === entry.full || f.startsWith(entry.full + path.sep))),
  );
  return (
    <Form
      navigationTitle={`Move "${entry.name}"`}
      actions={
        <ActionPanel>
          <Action.SubmitForm
            title="Move"
            onSubmit={async (v: { target: string }) => {
              const dest = path.join(v.target, entry.name);
              if (fs.existsSync(dest)) {
                await showToast({ style: Toast.Style.Failure, title: "An item with this name already exists there" });
                return;
              }
              fs.renameSync(entry.full, dest);
              await showToast({ title: "Moved", message: "/" + displayPath(v.target) });
              onDone();
              pop();
            }}
          />
        </ActionPanel>
      }
    >
      <Form.Dropdown id="target" title="Destination Folder">
        {folders.map((f) => (
          <Form.Dropdown.Item key={f} value={f} title={"/" + displayPath(f)} icon={Icon.Folder} />
        ))}
      </Form.Dropdown>
    </Form>
  );
}

type DateTimeParts = { date: string; time: string; datetime: string; day: string };

// Formats with the user's macOS Language & Region settings (Node's Intl doesn't follow them)
function macDateTime(now: Date): DateTimeParts {
  const script = `
    ObjC.import("Foundation");
    const d = $.NSDate.dateWithTimeIntervalSince1970(${now.getTime() / 1000});
    const f = (date, time) => ObjC.unwrap($.NSDateFormatter.localizedStringFromDateDateStyleTimeStyle(d, date, time));
    const weekday = $.NSDateFormatter.alloc.init;
    weekday.dateFormat = "EEEE";
    JSON.stringify({ date: f(1, 0), time: f(0, 1), datetime: f(1, 1), day: ObjC.unwrap(weekday.stringFromDate(d)) });
  `;
  return JSON.parse(execFileSync("/usr/bin/osascript", ["-l", "JavaScript", "-e", script], { encoding: "utf8" }));
}

// Formats with the user's Windows regional format settings
function windowsDateTime(now: Date): DateTimeParts {
  // Single quotes only, so that the script survives Windows command line quoting
  const script = [
    "[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding $false",
    `$d = [DateTimeOffset]::FromUnixTimeMilliseconds(${now.getTime()}).LocalDateTime`,
    "@{ date = $d.ToString('d'); time = $d.ToString('t'); datetime = $d.ToString('g'); day = $d.ToString('dddd') } | ConvertTo-Json -Compress",
  ].join("; ");
  const powershell = path.join(
    process.env.SystemRoot ?? "C:\\Windows",
    "System32\\WindowsPowerShell\\v1.0\\powershell.exe",
  );
  const out = execFileSync(powershell, ["-NoProfile", "-NonInteractive", "-Command", script], {
    encoding: "utf8",
    windowsHide: true,
  });
  return JSON.parse(out.replace(/^\uFEFF/, ""));
}

async function expandPlaceholders(text: string, escape: (s: string) => string = (s) => s): Promise<string> {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const clip = text.includes("{clipboard}") ? ((await Clipboard.readText()) ?? "") : "";
  let formatted: DateTimeParts | undefined;
  const local = () => (formatted ??= IS_WINDOWS ? windowsDateTime(now) : macDateTime(now));
  const map: Record<string, () => string> = {
    clipboard: () => escape(clip),
    date: () => local().date,
    isodate: () => `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`,
    time: () => local().time,
    datetime: () => local().datetime,
    day: () => local().day,
    uuid: () => crypto.randomUUID(),
  };
  return text.replace(/\{(clipboard|date|isodate|time|datetime|day|uuid)\}/g, (_, k) => map[k]());
}

function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br>");
}

// Tekstivastine sovelluksille, jotka eivät ymmärrä muotoilua
function htmlToText(html: string) {
  return html
    .replace(/<(style|script|head)[\s\S]*?<\/\1>/gi, "")
    .replace(/\r?\n/g, " ")
    .replace(/<(br|\/div|\/p|\/tr|\/li|\/h\d)[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .split("\n")
    .map((l) => l.trim())
    .join("\n")
    .trim();
}

// .html-snippetit liitetään muotoiltuina, muut pelkkänä tekstinä
async function readSnippet(file: string): Promise<string | Clipboard.Content> {
  const raw = fs.readFileSync(file, "utf8");
  if (!/\.html?$/i.test(file)) return expandPlaceholders(raw);
  const html = await expandPlaceholders(raw, escapeHtml);
  return { html, text: htmlToText(html) };
}

function escapeMarkdown(s: string) {
  return s.replace(/[\\`*_{}\[\]()<>#+\-.!|~]/g, "\\$&");
}

// Säilyttää rivinvaihdot ja välit sellaisinaan markdownissa
function textToMarkdown(text: string) {
  return text
    .split(/\r?\n/)
    .map((l) => escapeMarkdown(l).replace(/^\s+| {2,}/g, (m) => "\u00a0".repeat(m.length)))
    .join("  \n");
}

// Likimääräinen esikatselu: rivit, linkit ja kuvat säilyvät, muu tyyli jää pois
function htmlToMarkdown(html: string) {
  const kept: string[] = [];
  const keep = (md: string) => `\u0000${kept.push(md) - 1}\u0000`;
  const attr = (tag: string, name: string) => tag.match(new RegExp(`\\s${name}\\s*=\\s*["']([^"']*)["']`, "i"))?.[1];
  const marked = html
    .replace(/<img\b[^>]*>/gi, (tag) => {
      const src = attr(tag, "src");
      if (!src) return "";
      const size = ["width", "height"].flatMap((n) => (attr(tag, n) ? [`raycast-${n}=${attr(tag, n)}`] : []));
      const query = size.length ? (src.includes("?") ? "&" : "?") + size.join("&") : "";
      return keep(`![${attr(tag, "alt") ?? ""}](${src}${query})`);
    })
    .replace(/<a\b[^>]*>([\s\S]*?)<\/a>/gi, (tag, label) => {
      const href = attr(tag, "href");
      return href ? `${keep("[")}${label}${keep(`](${href})`)}` : label;
    });
  return textToMarkdown(htmlToText(marked)).replace(/\u0000(\d+)\u0000/g, (_, i) => kept[Number(i)]);
}

function preview(e: Entry) {
  try {
    if (e.isDir) {
      const children = readDir(e.full);
      if (!children.length) return "*Empty folder*";
      return children.map((c) => `${c.isDir ? "📁" : "📄"} ${escapeMarkdown(c.name)}`).join("  \n");
    }
    const raw = fs.readFileSync(e.full, "utf8");
    return /\.html?$/i.test(e.full) ? htmlToMarkdown(raw) : textToMarkdown(raw);
  } catch {
    return "*Preview not available*";
  }
}

function safeName(name: string) {
  const safe = name.trim().replace(/[\/\0]/g, "-");
  if (!IS_WINDOWS) return safe;
  // Windows also forbids these. A colon would silently write to a hidden alternate data stream.
  return safe.replace(/[<>:"\\|?*\x01-\x1f]/g, "-").replace(/[. ]+$/, "");
}

function NewForm({ dir, kind, onDone }: { dir: string; kind: "folder" | "snippet"; onDone: () => void }) {
  const { pop } = useNavigation();
  return (
    <Form
      navigationTitle={kind === "folder" ? "New Folder" : "New Snippet"}
      actions={
        <ActionPanel>
          <Action.SubmitForm
            title="Create"
            onSubmit={async (v: { name: string; content?: string; rich?: boolean }) => {
              const name = safeName(v.name || "");
              if (!name) {
                await showToast({ style: Toast.Style.Failure, title: "Name is missing" });
                return;
              }
              let content = v.content ?? "";
              let ext = ".txt";
              if (v.rich) {
                const { html } = await Clipboard.read();
                if (!html) {
                  await showToast({ style: Toast.Style.Failure, title: "No formatted content on the clipboard" });
                  return;
                }
                content = html;
                ext = ".html";
              }
              const target = path.join(dir, kind === "snippet" && !/\.(txt|html?)$/i.test(name) ? name + ext : name);
              if (fs.existsSync(target)) {
                await showToast({ style: Toast.Style.Failure, title: "Already exists" });
                return;
              }
              if (kind === "folder") fs.mkdirSync(target);
              else fs.writeFileSync(target, content);
              onDone();
              pop();
            }}
          />
        </ActionPanel>
      }
    >
      <Form.TextField id="name" title="Name" />
      {kind === "snippet" && <Form.TextArea id="content" title="Content" enableMarkdown={false} />}
      {kind === "snippet" && (
        <Form.Checkbox id="rich" label="Use formatted clipboard content" info="Saves an .html snippet. The Content field is ignored." />
      )}
    </Form>
  );
}

export default function Command() {
  const [dir, setDir] = useState<string | null>(null);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [global, setGlobal] = useState(false);

  // Palauta viimeksi käytetty kansio
  useEffect(() => {
    (async () => {
      fs.mkdirSync(ROOT, { recursive: true });
      const saved = await LocalStorage.getItem<string>(LAST_DIR_KEY);
      const ok = saved && isInsideRoot(saved) && fs.existsSync(saved) && fs.statSync(saved).isDirectory();
      setDir(ok ? saved : ROOT);
    })();
  }, []);

  const reload = useCallback(() => {
    if (!dir) return;
    setEntries(global ? readTree(ROOT) : readDir(dir));
  }, [dir, global]);

  useEffect(() => {
    if (!dir) return;
    LocalStorage.setItem(LAST_DIR_KEY, dir);
    reload();
  }, [dir, reload]);

  const rel = dir ? displayPath(dir) : "";
  const crumbs = rel ? "/" + rel : "/";

  async function remove(e: Entry) {
    if (
      await confirmAlert({
        title: `Delete "${e.name}"?`,
        message: e.isDir ? `The folder and all its contents will be moved to the ${IS_WINDOWS ? "Recycle Bin" : "Trash"}.` : undefined,
        primaryAction: { title: "Delete", style: Alert.ActionStyle.Destructive },
      })
    ) {
      await trash(e.full);
      reload();
    }
  }

  // Ensimmäinen toiminto on Enter, joten järjestys tulee asetuksesta
  function snippetActions(e: Entry) {
    const paste = (
      <Action
        key="paste"
        title="Paste"
        icon={Icon.Clipboard}
        onAction={async () => {
          // Sisältö jää myös leikepöydälle. Kopio ensin, jotta liittäminen ei palauta vanhaa sisältöä.
          const content = await readSnippet(e.full);
          await Clipboard.copy(content);
          await Clipboard.paste(content);
          await closeMainWindow();
        }}
      />
    );
    const copy = (
      <Action
        key="copy"
        title="Copy to Clipboard"
        icon={Icon.CopyClipboard}
        shortcut={SHORTCUTS.copy}
        onAction={async () => {
          await Clipboard.copy(await readSnippet(e.full));
          await showToast({ title: "Copied" });
          await popToRoot();
        }}
      />
    );
    return prefs.primaryAction === "copy" ? [copy, paste] : [paste, copy];
  }

  const creators = dir && (
    <ActionPanel.Section title="Create">
      <Action.Push
        title="New Snippet"
        icon={Icon.Plus}
        shortcut={SHORTCUTS.newSnippet}
        target={<NewForm dir={dir} kind="snippet" onDone={reload} />}
      />
      <Action.Push
        title="New Folder"
        icon={Icon.NewFolder}
        shortcut={SHORTCUTS.newFolder}
        target={<NewForm dir={dir} kind="folder" onDone={reload} />}
      />
    </ActionPanel.Section>
  );

  const scopeToggle = (
    <Action
      title={global ? "Search This Folder Only" : "Search All Folders"}
      icon={Icon.MagnifyingGlass}
      shortcut={SHORTCUTS.scope}
      onAction={() => setGlobal((g) => !g)}
    />
  );

  const up = dir && dir !== ROOT && (
    <Action
      title="Go Up a Folder"
      icon={Icon.ArrowUp}
      shortcut={SHORTCUTS.up}
      onAction={() => setDir(path.dirname(dir))}
    />
  );

  return (
    <List isShowingDetail={entries.length > 0} isLoading={dir === null} navigationTitle={global ? "All" : crumbs} searchBarPlaceholder={global ? "Search all folders" : `Search in ${crumbs}`}>
      {!global && dir && dir !== ROOT && (
        <List.Item
          title=".."
          subtitle="Up"
          icon={Icon.ArrowUp}
          detail={<List.Item.Detail markdown={preview({ name: "..", full: path.dirname(dir), isDir: true })} />}
          actions={
            <ActionPanel>
              <Action title="Go Up a Folder" onAction={() => setDir(path.dirname(dir))} />
              {scopeToggle}
              {creators}
            </ActionPanel>
          }
        />
      )}
      {entries.map((e) => (
        <List.Item
          key={e.full}
          title={e.name}
          subtitle={global ? displayPath(path.dirname(e.full)) : undefined}
          icon={e.isDir ? Icon.Folder : Icon.Text}
          detail={<List.Item.Detail markdown={preview(e)} />}
          actions={
            <ActionPanel>
              {e.isDir ? (
                <Action title="Open Folder" icon={Icon.Folder} onAction={() => setDir(e.full)} />
              ) : (
                <>
                  {snippetActions(e)}
                  <Action.Open title="Edit File" target={e.full} shortcut={SHORTCUTS.edit} />
                </>
              )}
              {up}
              {scopeToggle}
              {creators}
              <ActionPanel.Section>
                <Action.Push
                  title="Move to Folder…"
                  icon={Icon.ArrowRight}
                  shortcut={SHORTCUTS.move}
                  target={<MoveForm entry={e} onDone={reload} />}
                />
                <Action.ShowInFinder path={e.full} />
                <Action
                  title="Delete"
                  icon={Icon.Trash}
                  style={Action.Style.Destructive}
                  shortcut={SHORTCUTS.remove}
                  onAction={() => remove(e)}
                />
              </ActionPanel.Section>
            </ActionPanel>
          }
        />
      ))}
      <List.EmptyView
        title="Empty Folder"
        description={`Create a snippet or folder: ${IS_WINDOWS ? "Ctrl+N / Ctrl+Shift+N" : "⌘N / ⌘⇧N"}`}
        actions={
          <ActionPanel>
            {scopeToggle}
            {creators}
            {up}
          </ActionPanel>
        }
      />
    </List>
  );
}
