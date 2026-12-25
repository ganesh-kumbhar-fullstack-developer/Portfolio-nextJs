import { Bash } from "just-bash/browser";
import { initialFiles } from "./files.js";
import { createLinuxCommands, UNAVAILABLE } from "./linuxCommands.js";
import { HOME, session } from "./session.js";

const DISK_BYTES = 32 * 1024 * 1024;
const BUILTINS = ["cd", "export", "unset", "source", "type", "read", "set", "test", "exit"];

const singleCommand = (stmt) => {
  const commands = stmt.pipelines?.length === 1 ? stmt.pipelines[0].commands : [];
  return commands.length === 1 ? commands[0] : null;
};
const literal = (word) => word?.parts?.map((p) => p.value ?? "").join("") ?? "";
const arrayName = (name) => name.replace(/\[.*/, "");

/**
 * just-bash gives every exec() a fresh shell: only files survive, and variables if we hand them
 * back. Functions and arrays are kept here as parsed statements and replayed before each line.
 */
class Definitions {
  items = []; // { name, stmt }

  forget(name) {
    this.items = this.items.filter((d) => d.name !== name);
  }

  remember(statements) {
    for (const stmt of statements) {
      const cmd = singleCommand(stmt);
      if (!cmd) continue;
      if (cmd.type === "FunctionDef") {
        this.forget(cmd.name);
        this.items.push({ name: cmd.name, stmt });
      } else if (cmd.type === "SimpleCommand") {
        const name = literal(cmd.name);
        const args = (cmd.args ?? []).map(literal);
        if (name === "unset") args.forEach((a) => this.forget(a));
        else if (/^(declare|typeset)$/.test(name) && args.some((a) => /^-[aA]$/.test(a))) {
          this.items.push({ name: arrayName((args.find((a) => !a.startsWith("-")) ?? "").split("=")[0]), stmt });
        } else if (!cmd.name) {
          const arrays = (cmd.assignments ?? []).filter((a) => a.array || a.name.includes("["));
          if (!arrays.length) continue;
          const [first] = arrays;
          const declared = this.items.some((d) => d.name === first.name && singleCommand(d.stmt)?.name);
          if (first.array && !first.append && !declared) this.forget(first.name);
          this.items.push({ name: arrayName(first.name), stmt });
        }
      }
    }
  }
}

/** A here-document whose closing word has not been typed yet. */
function hasOpenHeredoc(source) {
  const rows = source.split("\n");
  const open = [];
  for (const row of rows) {
    if (open.length) {
      if (row.trim() === open[0]) open.shift();
      continue;
    }
    for (const m of row.matchAll(/(?<!<)<<-?\s*(['"]?)([A-Za-z_]\w*)\1/g)) open.push(m[2]);
  }
  return open.length > 0;
}

export function createShell() {
  let editor = null;
  const host = {
    tty: false,
    diskBytes: DISK_BYTES,
    openEditor: (path, name) => (editor = { path, name }),
  };

  const bash = new Bash({
    cwd: HOME,
    env: { HOME, USER: "guest", LOGNAME: "guest", SHELL: "/bin/bash", TERM: "xterm-256color", HOSTNAME: "ganesh-os", LANG: "en_US.UTF-8", BASH_ALIAS_ll: "ls -l", BASH_ALIAS_la: "ls -A" },
    files: initialFiles(),
    customCommands: createLinuxCommands(host),
    // No `network`/`fetch` option: the sandbox cannot make requests at all.
    // Loops run on the page's main thread, so runaway ones are cut off early.
    executionLimits: { maxCommandCount: 20000, maxLoopIterations: 20000, maxOutputSize: 2 * 1024 * 1024, maxFileSystemBytes: DISK_BYTES },
  });
  const ready = Promise.all(["/tmp", "/root", "/opt"].map((d) => bash.fs.mkdir(d, { recursive: true })));

  const defs = new Definitions();
  let env;
  let lastExit = 0;
  let armed = false; // only the typed line gets the prelude, not nested scripts
  let parsed = null;
  bash.registerTransformPlugin({
    name: "session-state",
    transform({ ast }) {
      if (!armed) return { ast };
      armed = false;
      parsed = ast.statements;
      const prelude = bash.transform(`shopt -s expand_aliases\n(exit ${lastExit})`).ast.statements;
      return { ast: { ...ast, statements: [...defs.items.map((d) => d.stmt), ...prelude, ...ast.statements] } };
    },
  });

  async function exec(source, { stdin, signal } = {}) {
    await ready;
    if (/(&&|\|)\s*$|(^|[^\\])\\$/.test(source) || hasOpenHeredoc(source)) return { incomplete: true };

    editor = null;
    parsed = null;
    armed = true;
    // Like isatty(): colour and columns only when `ls` & co. print straight to the screen
    host.tty = !/[|><`]|\$\(/.test(source);
    const r = await bash.exec(source, { cwd: session.getCwd(), env, replaceEnv: Boolean(env), stdin, signal });
    armed = false;

    if (!parsed && /got EOF|unexpected EOF/.test(r.stderr)) return { incomplete: true };
    lastExit = r.exitCode;
    if (parsed && !signal?.aborted) {
      defs.remember(parsed);
      env = { ...r.env };
      delete env["?"];
      const cwd = env.PWD ?? session.getCwd();
      session.setCwd((await bash.fs.exists(cwd)) ? cwd : HOME);
    }
    const stderr = r.stderr.replace(/(too many [^\n]*?|maximum [^\n]*?),? ?\(?[^\n]*increase executionLimits\.\w+/g, "stopped: this ran too long for the browser sandbox");
    return { stdout: r.stdout, stderr, exitCode: r.exitCode, editor };
  }

  // One line at a time, even when both terminals on the page are in use
  let queue = Promise.resolve();
  const run = (source, options) => {
    const result = queue.then(() => exec(source, options));
    queue = result.catch(() => {});
    return result;
  };

  const isDirectory = async (path) => (await bash.fs.stat(bash.fs.resolvePath(session.getCwd(), path)).catch(() => null))?.isDirectory ?? false;

  /** Tab completion for the last word: returns { value, options }. */
  async function complete(line, extraCommands = []) {
    await ready;
    const [, head, word] = line.match(/^(.*?)([^\s|;&<>]*)$/s);
    const isCommand = /(^|[|;&])\s*(sudo\s+)?$/.test(head) && !word.includes("/");
    let matches;
    let prefix = "";
    if (isCommand) {
      const functions = defs.items.filter((d) => singleCommand(d.stmt)?.type === "FunctionDef").map((d) => d.name);
      const binaries = (await bash.fs.readdir("/bin").catch(() => [])).filter((c) => !UNAVAILABLE.has(c));
      matches = [...extraCommands, ...BUILTINS, ...functions, ...binaries].filter((c) => c.startsWith(word)).map((c) => `${c} `);
    } else {
      prefix = word.slice(0, word.lastIndexOf("/") + 1);
      const partial = word.slice(prefix.length);
      const dir = bash.fs.resolvePath(session.getCwd(), prefix.replace(/^~(?=\/)/, HOME) || ".");
      const names = (await bash.fs.readdir(dir).catch(() => [])).filter((n) => n.startsWith(partial) && (partial.startsWith(".") || !n.startsWith(".")));
      matches = await Promise.all(names.map(async (n) => `${n.replace(/([\s'"\\$&;|()<>*?])/g, "\\$1")}${(await isDirectory(`${dir}/${n}`)) ? "/" : " "}`));
    }
    matches = [...new Set(matches)].sort();
    if (!matches.length) return { value: line, options: [] };
    let common = matches[0];
    for (const m of matches) while (!m.startsWith(common)) common = common.slice(0, -1);
    const value = common.length >= word.length - prefix.length ? head + prefix + common : line;
    return { value, options: matches.length > 1 ? matches.map((m) => m.trimEnd()) : [] };
  }

  return {
    run,
    complete,
    isDirectory,
    readFile: async (path) => ((await bash.fs.exists(path)) ? bash.fs.readFile(path) : ""),
    writeFile: (path, content) => bash.fs.writeFile(path, content),
  };
}
