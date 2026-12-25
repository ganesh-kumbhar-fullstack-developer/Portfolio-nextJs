// Lightweight handle on the visitor's shell. It lives in module memory only: no storage and
// no network, so every file edit is private to this tab and disappears on refresh.
// The interpreter itself (~370 KB gzipped) is only downloaded when someone uses the terminal.

export const HOME = "/home/guest";

const listeners = new Set();
let cwd = HOME;
let loading = null;

export const session = {
  history: [],
  getCwd: () => cwd,
  getServerCwd: () => HOME,
  setCwd(next) {
    if (next === cwd) return;
    cwd = next;
    listeners.forEach((l) => l());
  },
  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  load() {
    loading ??= import("./shell.js")
      .then((m) => m.createShell())
      .catch((err) => {
        loading = null; // allow a retry
        throw err;
      });
    return loading;
  },
};

export const displayPath = (path) => (path === HOME ? "~" : path.startsWith(`${HOME}/`) ? `~${path.slice(HOME.length)}` : path);
