// A folder as the app shows it: under the person's home folder, with ~ in place of the home folder, as macOS's
// own apps and the shell show it -- so the name of the account on the Mac is not on screen, in a screenshot or
// a recording (as Thrifty Builder's builder/src/tilde.ts does).
// The full path is still what is opened and kept; only what is shown changes. The home folder is Tauri's
// (@tauri-apps/api/path, homeDir).

/** `path` with `home` at its start written as ~; any other path as it is. */
export function tilde(path: string, home: string): string {
  const h = home.replace(/\/+$/, '')
  if (!h) return path
  if (path === h) return '~'
  return path.startsWith(`${h}/`) ? `~${path.slice(h.length)}` : path
}
