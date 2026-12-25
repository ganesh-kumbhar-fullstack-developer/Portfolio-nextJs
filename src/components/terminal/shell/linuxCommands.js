import { defineCommand } from "just-bash/browser";
import { packTar, unpackTar } from "modern-tar";
import { PORTFOLIO_TEXT } from "./files.js";
import { HOME, session } from "./session.js";

const ok = (stdout = "") => ({ stdout, stderr: "", exitCode: 0 });
const fail = (stderr, exitCode = 1) => ({ stdout: "", stderr: `${stderr}\n`, exitCode });
const lines = (rows) => ok(rows.length ? `${rows.join("\n")}\n` : "");

const decodeStdin = (stdin) => new TextDecoder().decode(Uint8Array.from(stdin ?? "", (c) => c.charCodeAt(0)));
const resolve = (ctx, path) => ctx.fs.resolvePath(ctx.cwd, path);
const baseName = (path) => path.split("/").pop();

/** Splits ["-la", "--color", "dir"] into short flags, long flags and operands. */
function parseArgs(args) {
  const flags = new Set();
  const operands = [];
  let raw = false;
  for (const a of args) {
    if (raw || a === "-" || !a.startsWith("-")) operands.push(a);
    else if (a === "--") raw = true;
    else if (a.startsWith("--")) flags.add(a.slice(2));
    else for (const c of a.slice(1)) flags.add(c);
  }
  return { flags, operands };
}

/** Text of the operand files, or stdin when there are none. */
async function readInput(ctx, operands) {
  if (!operands.length) return decodeStdin(ctx.stdin);
  const parts = [];
  for (const f of operands) parts.push(f === "-" ? decodeStdin(ctx.stdin) : await ctx.fs.readFile(resolve(ctx, f)));
  return parts.join("");
}

const upSeconds = () => Math.floor(performance.now() / 1000);
const clock = () => new Date().toTimeString().slice(0, 8);
function uptimeLine() {
  const m = Math.floor(upSeconds() / 60);
  return ` ${clock()} up ${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")},  1 user,  load average: 0.00, 0.00, 0.00`;
}

async function usedBytes(fs) {
  let total = 0;
  for (const p of fs.getAllPaths()) {
    const s = await fs.lstat(p).catch(() => null);
    if (s?.isFile) total += s.size;
  }
  return total;
}

function humanSize(n) {
  if (n < 1024) return String(n);
  let i = -1;
  do {
    n /= 1024;
    i++;
  } while (n >= 1024 && i < 3);
  return `${n < 10 ? n.toFixed(1) : Math.round(n)}${"KMGT"[i]}`;
}

/* ------------------------------------------------------------------ ls */

const isSystemPath = (p) => !p.startsWith(HOME) && !p.startsWith("/tmp");

function modeString(st) {
  const type = st.isSymbolicLink ? "l" : st.isDirectory ? "d" : "-";
  return type + [6, 3, 0].map((s) => ["r", "w", "x"].map((c, i) => ((st.mode >> s) & (4 >> i) ? c : "-")).join("")).join("");
}

function lsDate(d) {
  const month = d.toLocaleString("en-US", { month: "short" });
  const recent = Math.abs(Date.now() - d) < 182 * 864e5;
  const tail = recent ? d.toTimeString().slice(0, 5) : ` ${d.getFullYear()}`;
  return `${month} ${String(d.getDate()).padStart(2)} ${tail}`;
}

const LS_FLAGS = new Set([..."laA1hrtSdFRgoinpC", "all", "almost-all", "color", "color=auto", "color=always", "color=never", "human-readable", "reverse", "recursive", "directory", "classify"]);

async function ls(args, ctx, tty) {
  const { flags, operands } = parseArgs(args);
  const unknown = [...flags].find((f) => !LS_FLAGS.has(f));
  if (unknown) return fail(`ls: unrecognized option '${unknown.length > 1 ? "--" : "-"}${unknown}'`, 2);
  const has = (short, long) => flags.has(short) || flags.has(long);
  const long = ["l", "g", "o", "n"].some((f) => flags.has(f));
  const color = flags.has("color=always") || flags.has("color") || (tty && !flags.has("color=never"));

  const entry = async (path, name) => {
    const st = await ctx.fs.lstat(path);
    const target = st.isSymbolicLink ? await ctx.fs.readlink(path) : "";
    return { path, name, st, target };
  };
  const label = ({ name, st, target }) => {
    const exec = st.isFile && st.mode & 0o111;
    const code = st.isDirectory ? "1;34" : st.isSymbolicLink ? "36" : exec ? "32" : "";
    const suffix =
      (has("F", "classify") || flags.has("p")) && st.isDirectory ? "/" : has("F", "classify") ? (st.isSymbolicLink && !long ? "@" : exec ? "*" : "") : "";
    return `${color && code ? `\x1b[${code}m${name}\x1b[0m` : name}${suffix}${long && target ? ` -> ${target}` : ""}`;
  };
  const format = (entries) => {
    if (flags.has("t")) entries.sort((a, b) => b.st.mtime - a.st.mtime);
    if (flags.has("S")) entries.sort((a, b) => b.st.size - a.st.size);
    if (has("r", "reverse")) entries.reverse();
    if (!long) {
      const names = entries.map(label);
      if (!names.length) return "";
      return `${names.join(tty && !flags.has("1") ? "   " : "\n")}\n`;
    }
    const sizes = entries.map((e) => (has("h", "human-readable") ? humanSize(e.st.size) : String(e.st.size)));
    const width = Math.max(0, ...sizes.map((s) => s.length));
    return entries
      .map((e, i) => {
        const owner = isSystemPath(e.path) ? "root " : "guest";
        return `${modeString(e.st)} 1 ${owner} ${owner} ${sizes[i].padStart(width)} ${lsDate(e.st.mtime)} ${label(e)}\n`;
      })
      .join("");
  };

  const files = [];
  const dirs = [];
  let stderr = "";
  for (const name of operands.length ? operands : ["."]) {
    const path = resolve(ctx, name);
    try {
      const st = await ctx.fs.stat(path).catch(() => ctx.fs.lstat(path));
      if (st.isDirectory && !has("d", "directory")) dirs.push({ name, path });
      else files.push(await entry(path, name));
    } catch {
      stderr += `ls: cannot access '${name}': No such file or directory\n`;
    }
  }

  const blocks = files.length ? [format(files)] : [];
  const titled = operands.length > 1 || has("R", "recursive");
  while (dirs.length) {
    const { name, path } = dirs.shift();
    const all = has("a", "all");
    let names = (await ctx.fs.readdir(path)).sort((a, b) => a.localeCompare(b));
    if (!all && !has("A", "almost-all")) names = names.filter((n) => !n.startsWith("."));
    const entries = await Promise.all(names.map((n) => entry(resolve(ctx, `${path}/${n}`), n)));
    if (has("R", "recursive")) {
      dirs.unshift(...entries.filter((e) => e.st.isDirectory).map((e) => ({ name: `${name.replace(/\/$/, "")}/${e.name}`, path: e.path })));
    }
    if (all) entries.unshift(await entry(path, "."), await entry(resolve(ctx, `${path}/..`), ".."));
    const total = long ? `total ${entries.reduce((n, e) => n + Math.ceil((e.st.isFile ? e.st.size : 0) / 1024), 0)}\n` : "";
    blocks.push(`${titled ? `${name}:\n` : ""}${total}${format(entries)}`);
  }
  return { stdout: blocks.join("\n"), stderr, exitCode: stderr ? 2 : 0 };
}

/* ------------------------------------------------------------------ tar */

const pump = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());

async function tar(args, ctx) {
  const usage = "usage: tar -c|-x|-t [-zv] -f archive.tar[.gz] [-C dir] [files...]";
  const flags = new Set();
  const operands = [];
  let archive = null;
  let dir = ctx.cwd;
  const rest = [...args];
  if (rest[0] && !rest[0].startsWith("-")) rest[0] = `-${rest[0]}`; // old style: tar czf a.tgz x
  while (rest.length) {
    const a = rest.shift();
    if (a === "-C") dir = resolve(ctx, rest.shift() ?? ".");
    else if (/^-[a-z]+$/i.test(a)) {
      for (const [i, c] of [...a.slice(1)].entries()) {
        if (c !== "f") {
          flags.add(c);
          continue;
        }
        archive = a.slice(i + 2) || rest.shift();
        break;
      }
    } else operands.push(a);
  }
  if (!archive) return fail(usage, 2);
  const bad = [...flags].find((f) => !"cxtzvp".includes(f));
  if (bad) return fail(`tar: unsupported option -- '${bad}'\n${usage}`, 2);
  const file = resolve(ctx, archive);
  const log = [];

  if (flags.has("c")) {
    if (!operands.length) return fail("tar: Cowardly refusing to create an empty archive", 2);
    const entries = [];
    const add = async (path, name) => {
      const st = await ctx.fs.lstat(path);
      const header = { name: name.replace(/^\/+/, ""), mode: st.mode & 0o777, mtime: st.mtime, uid: 1000, gid: 1000 };
      log.push(name);
      if (st.isDirectory) {
        entries.push({ header: { ...header, name: `${header.name.replace(/\/$/, "")}/`, type: "directory", size: 0 } });
        for (const n of await ctx.fs.readdir(path)) await add(`${path}/${n}`, `${name.replace(/\/$/, "")}/${n}`);
      } else if (st.isSymbolicLink) {
        entries.push({ header: { ...header, type: "symlink", linkname: await ctx.fs.readlink(path), size: 0 } });
      } else {
        const body = await ctx.fs.readFileBuffer(path);
        entries.push({ header: { ...header, type: "file", size: body.length }, body });
      }
    };
    for (const f of operands) {
      const path = ctx.fs.resolvePath(dir, f);
      if (!(await ctx.fs.exists(path))) return fail(`tar: ${f}: Cannot stat: No such file or directory`, 2);
      await add(path, f);
    }
    let bytes = await packTar(entries);
    if (flags.has("z")) bytes = await pump(bytes, new CompressionStream("gzip"));
    await ctx.fs.writeFile(file, bytes);
    return flags.has("v") ? lines(log) : ok();
  }

  if (!flags.has("x") && !flags.has("t")) return fail(usage, 2);
  if (!(await ctx.fs.exists(file))) return fail(`tar: ${archive}: Cannot open: No such file or directory`, 2);
  let bytes = await ctx.fs.readFileBuffer(file);
  let entries;
  try {
    if (bytes[0] === 0x1f && bytes[1] === 0x8b) bytes = await pump(bytes, new DecompressionStream("gzip"));
    entries = await unpackTar(bytes);
  } catch {
    return fail("tar: This does not look like a tar archive", 2);
  }
  for (const { header, data } of entries) {
    const wanted = !operands.length || operands.some((o) => header.name === o || header.name.startsWith(`${o.replace(/\/$/, "")}/`));
    if (!wanted) continue;
    log.push(header.name);
    if (flags.has("t")) continue;
    const path = ctx.fs.resolvePath(dir, header.name);
    if (header.type === "directory") {
      await ctx.fs.mkdir(path, { recursive: true });
      continue;
    }
    await ctx.fs.mkdir(ctx.fs.resolvePath(path, ".."), { recursive: true });
    if (header.type === "symlink") await ctx.fs.symlink(header.linkname, path);
    else {
      await ctx.fs.writeFile(path, data ?? new Uint8Array());
      await ctx.fs.chmod(path, header.mode ?? 0o644);
    }
  }
  return flags.has("t") || flags.has("v") ? lines(log) : ok();
}

// just-bash's own gzip needs node:zlib, so use the browser's compression streams
async function gzip(args, ctx, name) {
  const { flags, operands } = parseArgs(args);
  const inflate = name !== "gzip" || flags.has("d");
  const toStdout = name === "zcat" || flags.has("c") || flags.has("stdout");
  const convert = (bytes) => {
    if (inflate && (bytes[0] !== 0x1f || bytes[1] !== 0x8b)) throw new Error("not in gzip format");
    return pump(bytes, inflate ? new DecompressionStream("gzip") : new CompressionStream("gzip"));
  };
  const binary = (bytes) => {
    let text = "";
    for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return text;
  };

  if (!operands.length) {
    const input = Uint8Array.from(ctx.stdin ?? "", (c) => c.charCodeAt(0));
    return { ...ok(binary(await convert(input))), stdoutKind: "bytes" };
  }
  let out = "";
  for (const f of operands) {
    const path = resolve(ctx, f);
    if (!(await ctx.fs.exists(path))) return fail(`${name}: ${f}: No such file or directory`);
    if ((await ctx.fs.stat(path)).isDirectory) return fail(`${name}: ${f} is a directory -- ignored`, 2);
    if (inflate && !toStdout && !f.endsWith(".gz")) return fail(`${name}: ${f}: unknown suffix -- ignored`, 2);
    const result = await convert(await ctx.fs.readFileBuffer(path));
    if (toStdout) {
      out += binary(result);
      continue;
    }
    const target = inflate ? path.slice(0, -3) : `${path}.gz`;
    if ((await ctx.fs.exists(target)) && !flags.has("f")) return fail(`${name}: ${baseName(target)} already exists; use -f to overwrite`, 2);
    await ctx.fs.writeFile(target, result);
    if (!flags.has("k")) await ctx.fs.rm(path);
  }
  return { ...ok(out), stdoutKind: "bytes" };
}

/** `diff -r`: compare two directory trees, using the built-in diff for each pair of files. */
async function diffTrees(options, a, b, ctx) {
  const isDir = async (p) => (await ctx.fs.stat(resolve(ctx, p))).isDirectory;
  let stdout = "";
  let exitCode = 0;
  const [left, right] = await Promise.all([a, b].map((d) => ctx.fs.readdir(resolve(ctx, d))));
  for (const name of [...new Set([...left, ...right])].sort()) {
    const [x, y] = [`${a}/${name}`, `${b}/${name}`];
    let r;
    if (!left.includes(name) || !right.includes(name)) {
      r = { stdout: `Only in ${left.includes(name) ? a : b}: ${name}\n`, exitCode: 1 };
    } else if ((await isDir(x)) && (await isDir(y))) r = await diffTrees(options, x, y, ctx);
    else {
      r = await ctx.origCommand([...options, x, y]);
      if (r.stderr) return r;
      if (r.stdout && !options.includes("-q")) r = { ...r, stdout: `diff -r ${x} ${y}\n${r.stdout}` };
    }
    stdout += r.stdout;
    exitCode = Math.max(exitCode, r.exitCode);
  }
  return { stdout, stderr: "", exitCode };
}

/* ------------------------------------------------------------------ bc / cal */

/** Small recursive-descent calculator: + - * / % ^, parentheses, sqrt(), variables, scale. */
function bc(source) {
  const vars = { scale: 0 };
  const trunc = (n, scale) => {
    const f = 10 ** scale;
    return Math.trunc(Number((n * f).toPrecision(15))) / f;
  };
  const out = [];
  for (const stmt of source.split(/[\n;]/)) {
    const text = stmt.replace(/#.*/, "").trim();
    if (!text) continue;
    if (text === "quit") break;
    const assign = text.match(/^([a-z]\w*)\s*=(?!=)(.*)$/);
    const tokens = (assign ? assign[2] : text).match(/\d*\.\d+|\d+\.?|[a-z]\w*|[<>=!]=|\S/g) ?? [];
    let divided = false;
    const next = (t) => (tokens[0] === t ? tokens.shift() : null);
    const primary = () => {
      const t = tokens.shift();
      if (t === "-") return -power();
      if (t === "(") {
        const v = compare();
        if (!next(")")) throw new Error("syntax error");
        return v;
      }
      if (t === "sqrt" && next("(")) {
        const v = compare();
        if (!next(")")) throw new Error("syntax error");
        if (v < 0) throw new Error("square root of a negative number");
        divided = true;
        return trunc(Math.sqrt(v), vars.scale);
      }
      if (/^[\d.]/.test(t ?? "") && t !== ".") return Number(t);
      if (/^[a-z]/.test(t ?? "")) return vars[t] ?? 0;
      throw new Error("syntax error");
    };
    const power = () => {
      const base = primary();
      return next("^") ? base ** power() : base;
    };
    const term = () => {
      let v = power();
      while (["*", "/", "%"].includes(tokens[0])) {
        const op = tokens.shift();
        const r = power();
        if (op === "*") v *= r;
        else {
          if (r === 0) throw new Error("divide by zero");
          const q = trunc(v / r, vars.scale);
          v = op === "/" ? q : v - q * r;
          divided = true;
        }
      }
      return v;
    };
    const sum = () => {
      let v = term();
      while (tokens[0] === "+" || tokens[0] === "-") v = tokens.shift() === "+" ? v + term() : v - term();
      return v;
    };
    const compare = () => {
      const l = sum();
      if (!/^([<>]=?|[=!]=)$/.test(tokens[0] ?? "")) return l;
      const op = tokens.shift();
      const r = sum();
      return Number({ "<": l < r, ">": l > r, "<=": l <= r, ">=": l >= r, "==": l === r, "!=": l !== r }[op]);
    };
    const value = compare();
    if (tokens.length) throw new Error("syntax error");
    if (assign) vars[assign[1]] = value;
    else if (divided && vars.scale) out.push(value.toFixed(vars.scale));
    else out.push(Number.isSafeInteger(value) ? String(value) : String(Number(value.toPrecision(15))));
  }
  return out;
}

function calendar(year, month) {
  const title = new Date(year, month - 1).toLocaleString("en-US", { month: "long", year: "numeric" });
  const cells = [
    ...Array(new Date(year, month - 1, 1).getDay()).fill("  "),
    ...Array.from({ length: new Date(year, month, 0).getDate() }, (_, i) => String(i + 1).padStart(2)),
  ];
  const rows = [title.padStart(Math.floor((20 + title.length) / 2)), "Su Mo Tu We Th Fr Sa"];
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7).join(" "));
  return rows;
}

/* ------------------------------------------------------------------ registry */

// Real programs that need a kernel, a network or a package manager. Say so honestly.
const NEEDS_NETWORK = ["curl", "wget", "ping", "ssh", "scp", "sftp", "rsync", "ftp", "telnet", "nc", "nslookup", "dig", "traceroute", "netstat", "ss", "ifconfig", "ip"];
const NOT_AVAILABLE = [
  "apt", "apt-get", "dpkg", "yum", "dnf", "pacman", "snap", "brew", "pip", "pip3", "npm", "npx", "yarn", "node", "python", "python3",
  "git", "docker", "docker-compose", "kubectl", "systemctl", "service", "journalctl", "mount", "umount", "fdisk", "reboot", "shutdown",
  "poweroff", "passwd", "useradd", "userdel", "usermod", "groupadd", "crontab", "tmux", "screen", "strace", "gcc", "make", "zip", "unzip", "watch",
];

/**
 * Commands layered over just-bash's built-ins. `host` is the live shell:
 * { tty: is stdout the screen?, openEditor(path, name) }.
 */
export function createLinuxCommands(host) {
  const commands = [];
  const def = (name, summary, run) => {
    commands.push(
      defineCommand(name, async (args, ctx) => {
        if (args[0] === "--help" && summary) return ok(`${name} - ${summary}\n`);
        try {
          return await run(args, ctx);
        } catch (err) {
          return fail(`${name}: ${err.message}`);
        }
      }),
    );
  };

  for (const [name, text] of Object.entries(PORTFOLIO_TEXT)) def(name, "portfolio section as plain text", async () => ok(text));

  // Files
  def("ls", "list directory contents: ls [-laAhrtSRdF1] [file...]", (a, ctx) => ls(a, ctx, host.tty));
  def("tar", "create (-c), list (-t) or extract (-x) archives: tar -czf out.tgz dir", tar);
  for (const name of ["gzip", "gunzip", "zcat"]) {
    def(name, "compress or expand files: gzip [-dkcf] [file...]", (a, ctx) => gzip(a, ctx, name));
  }
  def("diff", null, async (args, ctx) => {
    const recursive = args.some((a) => a === "--recursive" || /^-[a-z]*r/.test(a));
    if (!recursive) return ctx.origCommand(args);
    const options = args.filter((a) => a.startsWith("-") && a !== "--recursive").map((a) => (a.startsWith("--") ? a : a.replace("r", ""))).filter((a) => a !== "-");
    const operands = args.filter((a) => !a.startsWith("-"));
    if (operands.length !== 2) return fail("usage: diff -r dir1 dir2", 2);
    const kinds = await Promise.all(operands.map(async (o) => (await ctx.fs.stat(resolve(ctx, o)).catch(() => null))?.isDirectory));
    if (!kinds[0] || !kinds[1]) return ctx.origCommand([...options, ...operands]);
    return diffTrees(options, ...operands.map((o) => o.replace(/\/$/, "")), ctx);
  });
  // The built-in wants "-s -d + -"; people type "-sd+"
  def("paste", null, (args, ctx) => {
    const split = args.flatMap((a) => {
      const m = a.match(/^-(s?)d(.*)$/s);
      return m ? [...(m[1] ? ["-s"] : []), "-d", ...(m[2] ? [m[2]] : [])] : [a];
    });
    const operands = split.filter((a, i) => a === "-" || (!a.startsWith("-") && split[i - 1] !== "-d"));
    return ctx.origCommand(operands.length || args.includes("--help") ? split : [...split, "-"]);
  });
  def("rm", null, async (args, ctx) => {
    const { flags, operands } = parseArgs(args);
    const recursive = ["r", "R", "recursive"].some((f) => flags.has(f));
    if (recursive && !flags.has("no-preserve-root") && operands.some((p) => resolve(ctx, p) === "/")) {
      return fail("rm: it is dangerous to operate recursively on '/'\nrm: use --no-preserve-root to override this failsafe");
    }
    return ctx.origCommand(args.filter((a) => a !== "--no-preserve-root"));
  });
  def("realpath", "print the resolved absolute path", async (args, ctx) => {
    const out = [];
    for (const f of parseArgs(args).operands) {
      const path = resolve(ctx, f);
      if (!(await ctx.fs.exists(path))) return fail(`realpath: ${f}: No such file or directory`);
      out.push(await ctx.fs.realpath(path));
    }
    return out.length ? lines(out) : fail("realpath: missing operand");
  });
  def("truncate", "set a file's size: truncate -s SIZE file...", async (args, ctx) => {
    const i = args.findIndex((a) => a.startsWith("-s"));
    const attached = args[i]?.length > 2;
    const size = Number(attached ? args[i].slice(2) : args[i + 1]);
    const files = args.filter((_, n) => n !== i && (attached || n !== i + 1));
    if (i < 0 || !Number.isInteger(size) || size < 0 || size > 1e6 || !files.length) return fail("usage: truncate -s SIZE file...  (SIZE in bytes, up to 1000000)");
    for (const f of files) {
      const path = resolve(ctx, f);
      const next = new Uint8Array(size);
      if (await ctx.fs.exists(path)) next.set((await ctx.fs.readFileBuffer(path)).subarray(0, size));
      await ctx.fs.writeFile(path, next);
    }
    return ok();
  });
  def("cmp", "compare two files byte by byte", async (args, ctx) => {
    const { flags, operands } = parseArgs(args);
    if (operands.length !== 2) return fail("usage: cmp [-s] file1 file2", 2);
    const [a, b] = await Promise.all(operands.map((f) => ctx.fs.readFileBuffer(resolve(ctx, f))));
    const at = a.findIndex((v, i) => v !== b[i]);
    if (at < 0 && a.length === b.length) return ok();
    const eof = at < 0 || at >= b.length;
    const message = eof ? `cmp: EOF on ${a.length < b.length ? operands[0] : operands[1]}\n` : `${operands.join(" ")} differ: byte ${at + 1}\n`;
    return { stdout: flags.has("s") || eof ? "" : message, stderr: eof && !flags.has("s") ? message : "", exitCode: 1 };
  });
  for (const name of ["chown", "chgrp"]) {
    def(name, "change file ownership", async (args, ctx) => {
      const [owner, ...files] = parseArgs(args).operands;
      if (!owner || !files.length) return fail(`${name}: missing operand`);
      for (const f of files) if (!(await ctx.fs.exists(resolve(ctx, f)))) return fail(`${name}: cannot access '${f}': No such file or directory`);
      return /^:?guest(:guest)?$/.test(owner) ? ok() : fail(`${name}: changing ownership of '${files[0]}': Operation not permitted`);
    });
  }
  for (const name of ["less", "more"]) {
    def(name, "print a file (scroll the terminal to page through it)", async (args, ctx) => ok(await readInput(ctx, parseArgs(args).operands)));
  }
  for (const name of ["nano", "vim", "vi", "emacs"]) {
    def(name, "edit a file in the built-in editor", async (args, ctx) => {
      const [file] = parseArgs(args).operands.filter((o) => !o.startsWith("+"));
      if (!file) return fail(`usage: ${name} <file>`);
      if (!host.tty) return fail(`${name}: output is not a terminal`);
      const path = resolve(ctx, file);
      if (await ctx.fs.exists(path)) {
        if ((await ctx.fs.stat(path)).isDirectory) return fail(`${name}: ${file}: Is a directory`);
      } else if (!(await ctx.fs.exists(resolve(ctx, `${path}/..`)))) {
        return fail(`${name}: ${file}: No such file or directory`);
      }
      host.openEditor(path, name);
      return ok();
    });
  }

  // Text and numbers
  def("bc", "calculator: echo 'scale=2; 10/3' | bc", async (args, ctx) => lines(bc(`${args.includes("-l") ? "scale=20\n" : ""}${await readInput(ctx, parseArgs(args).operands)}`)));
  def("factor", "print prime factors", async (args, ctx) => {
    const nums = args.length ? args : decodeStdin(ctx.stdin).split(/\s+/).filter(Boolean);
    return lines(
      nums.map((raw) => {
        let n = Number(raw);
        if (!Number.isInteger(n) || n < 1 || n > 1e12) throw new Error(`'${raw}' is not an integer from 1 to 10^12`);
        const out = [];
        for (let p = 2; p * p <= n; p++) while (n % p === 0) (out.push(p), (n /= p));
        if (n > 1) out.push(n);
        return `${raw}: ${out.join(" ")}`;
      }),
    );
  });
  def("shuf", "shuffle lines: shuf [-n COUNT] [-e] [file | words...]", async (args, ctx) => {
    let count = Infinity;
    const rest = [];
    for (let i = 0; i < args.length; i++) {
      if (args[i] === "-n") count = Number(args[++i]);
      else if (/^-n\d+$/.test(args[i])) count = Number(args[i].slice(2));
      else rest.push(args[i]);
    }
    if (Number.isNaN(count)) return fail("shuf: invalid line count");
    const rows = rest[0] === "-e" ? rest.slice(1) : (await readInput(ctx, rest)).replace(/\n$/, "").split("\n");
    for (let i = rows.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [rows[i], rows[j]] = [rows[j], rows[i]];
    }
    return lines(rows.slice(0, count));
  });
  def("cal", "show a calendar: cal [[month] year]", async (args) => {
    const now = new Date();
    const nums = args.map(Number);
    const year = nums.length ? nums.at(-1) : now.getFullYear();
    if (nums.length > 2 || !Number.isInteger(year) || year < 1 || year > 9999) return fail("usage: cal [[month] year]");
    if (nums.length === 1) return lines(Array.from({ length: 12 }, (_, i) => [...calendar(year, i + 1), ""]).flat());
    const month = nums.length === 2 ? nums[0] : now.getMonth() + 1;
    return month >= 1 && month <= 12 ? lines(calendar(year, month)) : fail(`cal: ${args[0]} is not a month number (1..12)`);
  });
  // just-bash wants "-I {}" / "-n 1"; people type "-I{}" / "-n1"
  def("xargs", null, (args, ctx) => ctx.origCommand(args.flatMap((a) => (/^-[InP]./.test(a) ? [a.slice(0, 2), a.slice(2)] : [a]))));

  // System
  const user = (ctx) => (ctx.env.get("USER") === "root" ? "root" : "guest");
  def("whoami", "print the current user", async (_, ctx) => ok(`${user(ctx)}\n`));
  def("logname", "print the login name", async () => ok("guest\n"));
  def("users", "print logged-in users", async () => ok("guest\n"));
  def("groups", "print group memberships", async (_, ctx) => ok(`${user(ctx)}\n`));
  def("id", "print user and group ids", async (args, ctx) => {
    const name = user(ctx);
    const uid = name === "root" ? 0 : 1000;
    if (args[0] === "-u" || args[0] === "-g") return ok(`${uid}\n`);
    if (/^-(un|nu|gn|ng)$/.test(args[0] ?? "")) return ok(`${name}\n`);
    return ok(`uid=${uid}(${name}) gid=${uid}(${name}) groups=${uid}(${name})\n`);
  });
  def("hostname", "print the host name", async () => ok("ganesh-os\n"));
  def("arch", "print the machine architecture", async () => ok("x86_64\n"));
  def("tty", "print the terminal name", async () => ok("/dev/pts/0\n"));
  def("nproc", "print the number of processors", async () => ok(`${navigator.hardwareConcurrency || 1}\n`));
  def("uname", "print system information", async (args) => {
    const { flags } = parseArgs(args);
    const parts = [["s", "Linux"], ["n", "ganesh-os"], ["r", "2.0.0-browser"], ["v", "#1 SMP"], ["m", "x86_64"], ["o", "GNU/Linux"]];
    if (flags.has("a")) return ok(`${parts.map(([, v]) => v).join(" ")}\n`);
    const picked = parts.filter(([f]) => flags.has(f)).map(([, v]) => v);
    return ok(`${picked.join(" ") || "Linux"}\n`);
  });
  def("uptime", "how long this page has been open", async () => ok(`${uptimeLine()}\n`));
  for (const name of ["w", "who"]) {
    def(name, "show who is logged in", async () => ok(`${name === "w" ? `${uptimeLine()}\nUSER     TTY      WHAT\n` : ""}guest    pts/0    ${name === "w" ? "bash" : new Date(performance.timeOrigin).toLocaleString()}\n`));
  }
  const processes = "    PID TTY          TIME CMD\n      1 pts/0    00:00:00 bash\n";
  def("ps", "list processes", async (args) => {
    if (!args.length) return ok(`${processes}      2 pts/0    00:00:00 ps\n`);
    return ok(`USER         PID %CPU %MEM TTY      STAT COMMAND\nguest          1  0.0  0.1 pts/0    Ss   bash\nguest          2  0.0  0.0 pts/0    R+   ps ${args.join(" ")}\n`);
  });
  for (const name of ["top", "htop"]) {
    def(name, "one snapshot of running processes", async () => ok(`top -${uptimeLine()}\nTasks: 1 total, 1 running, 0 sleeping, 0 stopped\n\n${processes}`));
  }
  for (const name of ["kill", "killall", "pkill"]) {
    def(name, "send a signal to a process", async (args) => {
      const target = args.filter((a) => !a.startsWith("-"))[0];
      if (!target) return fail(`usage: ${name} <process>`);
      return target === "1" || target === "bash" ? fail(`${name}: (${target}) - Operation not permitted`) : fail(`${name}: (${target}) - No such process`);
    });
  }
  def("free", "sandbox memory in use", async (_, ctx) => {
    const used = Math.ceil((await usedBytes(ctx.fs)) / 1024);
    const total = host.diskBytes / 1024;
    return ok(`${" ".repeat(8)}${["total", "used", "free"].map((s) => s.padStart(12)).join("")}\nMem:    ${[total, used, total - used].map((n) => String(n).padStart(12)).join("")}\n`);
  });
  def("df", "sandbox disk usage", async (args, ctx) => {
    const used = await usedBytes(ctx.fs);
    const total = host.diskBytes;
    const show = args.includes("-h") ? humanSize : (n) => String(Math.ceil(n / 1024));
    const cols = [show(total), show(used), show(total - used), `${Math.ceil((used / total) * 100)}%`];
    return ok(`Filesystem        Size      Used     Avail  Use% Mounted on\nbrowser-memory${cols.map((c, i) => c.padStart([8, 10, 10, 6][i])).join("")} /\n`);
  });
  def("sync", "flush file system buffers", async () => ok());
  // Hide the interpreter's own bookkeeping variables
  for (const name of ["env", "printenv"]) {
    def(name, null, async (args, ctx) => {
      const r = await ctx.origCommand(args);
      return args.length ? r : { ...r, stdout: r.stdout.replace(/^IFS=[^=]*\n(?=\w+=)/m, "").replace(/^(BASH_ALIAS_\w+|\?|OPTIND|SHELLOPTS|BASHOPTS)=.*\n/gm, "") };
    });
  }

  // Shell helpers
  def("history", "list the commands typed so far", async (args) => {
    if (args[0] === "-c") {
      session.history.length = 0;
      return ok();
    }
    const rows = session.history.map((h, i) => `${String(i + 1).padStart(5)}  ${h}`);
    return lines(Number(args[0]) > 0 ? rows.slice(-Number(args[0])) : rows);
  });
  def("man", "show a command's manual: man <command>", async (args, ctx) => {
    const name = args.at(-1);
    if (!name) return fail("What manual page do you want?");
    if (!ctx.getRegisteredCommands().includes(name)) return fail(`No manual entry for ${name}`, 16);
    return ctx.exec(name, { args: ["--help"], cwd: ctx.cwd });
  });
  def("sudo", "run a command as root (inside this sandbox)", async (args, ctx) => {
    while (args[0]?.startsWith("-")) args = args.slice(1);
    if (!args.length) return fail("usage: sudo <command>");
    return ctx.exec(args[0], { args: args.slice(1), cwd: ctx.cwd, env: { USER: "root" }, stdin: ctx.stdin, stdinKind: "bytes", signal: ctx.signal });
  });
  def("su", "switch user", async () => fail("su: this sandbox only has the guest user - try `sudo <command>`"));

  for (const name of NEEDS_NETWORK) def(name, null, async () => fail(`${name}: network access is disabled in this browser sandbox`));
  for (const name of NOT_AVAILABLE) def(name, null, async () => fail(`${name}: not available in this browser sandbox`));

  return commands;
}

export const UNAVAILABLE = new Set([...NEEDS_NETWORK, ...NOT_AVAILABLE]);
