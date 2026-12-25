"use client";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { runPortfolioCommand, sectionId, COMMAND_NAMES } from "./commands.jsx";
import { displayPath, session } from "./shell/session.js";
import Editor from "./Editor.jsx";
import Output from "./Output.jsx";

function Prompt({ path }) {
  return (
    <span className="shrink-0 select-none">
      <span className="text-accent">guest@ganesh-os</span>
      <span className="text-subtle">:</span>
      <span className="text-cyan">{displayPath(path)}</span>
      <span className="text-subtle">$ </span>
    </span>
  );
}

// Commands that would wait for typed input: `cat > file`, `tee file`, a bare `bc`, `read name`
const READS_KEYBOARD = /^(cat(\s+-)?(\s*>>?\s*[^\s|;&<>]+)?|tee(\s+-a)?(\s+[^\s|;&<>-][^\s|;&<>]*)+|(bc|sort|wc|uniq|tac|rev|nl)(\s+-\w+)*|read(\s+[^|;&<>]*)?)$/;

let uid = 0;

/**
 * Interactive terminal. `autoRun` types those commands on mount (until the visitor
 * interacts). `onExit` lets the `exit` command close a surrounding modal.
 */
export default function Terminal({ autoRun = [], autoFocus = false, onExit, onNavigate, className = "", title = "guest@ganesh-os: ~" }) {
  const [lines, setLines] = useState([]);
  const [value, setValue] = useState("");
  const [typing, setTyping] = useState("");
  const [cursor, setCursor] = useState(-1);
  const [busy, setBusy] = useState(false);
  // Multi-line input: { kind: "script" | "stdin", rows, command }
  const [pending, setPending] = useState(null);
  const [editor, setEditor] = useState(null);
  const cwd = useSyncExternalStore(session.subscribe, session.getCwd, session.getServerCwd);
  const abortRef = useRef(null);
  const inputRef = useRef(null);
  const scrollRef = useRef(null);
  const interacted = useRef(false);

  const print = useCallback((...entries) => {
    setLines((prev) => [...prev, ...entries.map((e) => ({ id: ++uid, ...e }))].slice(-500));
  }, []);

  const echo = useCallback((content, path = session.getCwd()) => print({ kind: "cmd", content, path }), [print]);

  const navigate = useCallback(
    (id) => {
      onNavigate?.();
      setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" }), onNavigate ? 120 : 0);
    },
    [onNavigate],
  );

  /** Styled portfolio commands need no shell. Returns false when the line is not one of them. */
  const runStyled = useCallback(
    (cmd) => {
      const output = runPortfolioCommand(cmd, { exit: onExit, navigate, close: onNavigate });
      if (output === undefined) return false;
      if (output) print({ kind: "out", content: output });
      return true;
    },
    [navigate, onExit, onNavigate, print],
  );

  const runShell = async (source, stdin) => {
    const abort = new AbortController();
    abortRef.current = abort;
    setBusy(true);
    try {
      const shell = await session.load();
      const target = source.match(/^\s*cd\s+([\w/~.-]+)\s*$/)?.[1];
      const section = target && sectionId(target);
      if (section && !(await shell.isDirectory(target))) {
        navigate(section);
        print({ kind: "out", content: <span className="text-muted">→ {section}</span> });
        return;
      }
      const r = await shell.run(source, { stdin, signal: abort.signal });
      if (abort.signal.aborted) return;
      if (r.incomplete) {
        setPending({ kind: "script", rows: source.split("\n") });
        return;
      }
      let { stdout } = r;
      const cleared = stdout.lastIndexOf("\x1b[2J");
      if (cleared >= 0) {
        setLines([]);
        stdout = stdout.slice(cleared).replace(/^\x1b\[2J(\x1b\[H)?/, "");
      }
      if (stdout) print({ kind: "out", content: <Output text={stdout} /> });
      if (r.stderr) print({ kind: "out", content: <Output text={r.stderr} error /> });
      if (r.exitCode === 127 && /command not found/.test(r.stderr)) {
        print({ kind: "out", content: <span className="text-subtle">type `help` to see what works here</span> });
      }
      if (r.editor) setEditor({ ...r.editor, initial: await shell.readFile(r.editor.path), shell });
    } catch (err) {
      print({ kind: "out", content: <span className="text-danger">shell failed: {err.message}. try again.</span> });
    } finally {
      abortRef.current = null;
      setBusy(false);
    }
  };

  const submit = (raw) => {
    if (pending) {
      const rows = [...pending.rows, raw];
      print({ kind: "raw", content: `${pending.kind === "script" ? "> " : ""}${raw}` });
      if (pending.kind === "stdin" && !/^read\b/.test(pending.command)) {
        setPending({ ...pending, rows });
        return;
      }
      setPending(null);
      if (pending.kind === "stdin") runShell(pending.command, `${raw}\n`);
      else {
        session.history[session.history.length - 1] = rows.join("\n");
        runShell(rows.join("\n"));
      }
      return;
    }

    const cmd = raw.replace(/!!/g, () => session.history.at(-1) ?? "!!");
    echo(cmd);
    const line = cmd.trim();
    if (!line) return;
    session.history.push(cmd);
    if (runStyled(line)) return;
    if (READS_KEYBOARD.test(line)) {
      setPending({ kind: "stdin", rows: [], command: line });
      session.load().catch(() => {}); // runShell reports a failed download
    } else runShell(cmd);
  };

  const endOfInput = () => {
    if (pending?.kind === "stdin") {
      const { rows, command } = pending;
      setPending(null);
      runShell(command, rows.map((r) => `${r}\n`).join(""));
    } else if (!pending) onExit?.();
  };

  const interrupt = () => {
    abortRef.current?.abort();
    if (busy || pending) print({ kind: "raw", content: `${value}^C` });
    else echo(`${value}^C`);
    setPending(null);
    setValue("");
    setCursor(-1);
  };

  const complete = async () => {
    const before = value;
    const shell = await session.load().catch(() => null);
    if (!shell) return;
    const { value: next, options } = await shell.complete(before, COMMAND_NAMES);
    if (inputRef.current?.value !== before) return; // kept typing meanwhile
    if (next !== before) setValue(next);
    else if (options.length) {
      echo(before);
      print({ kind: "out", content: <span className="text-muted">{options.slice(0, 80).join("   ")}{options.length > 80 && " …"}</span> });
    }
  };

  // Stop whatever is still running when the terminal closes
  useEffect(() => () => abortRef.current?.abort(), []);

  // Auto-typed intro (skipped as soon as the visitor touches the terminal)
  useEffect(() => {
    if (!autoRun.length) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const booting = !document.documentElement.classList.contains("booted");
    let cancelled = false;
    const timers = [];
    const wait = (ms) => new Promise((r) => timers.push(setTimeout(r, ms)));

    (async () => {
      await wait(reduce ? 0 : booting ? 2300 : 500);
      for (const cmd of autoRun) {
        if (cancelled || interacted.current) return;
        if (!reduce) {
          for (let i = 1; i <= cmd.length; i++) {
            if (cancelled || interacted.current) return;
            setTyping(cmd.slice(0, i));
            await wait(55 + Math.random() * 45);
          }
          await wait(250);
        }
        if (cancelled || interacted.current) return;
        setTyping("");
        echo(cmd);
        session.history.push(cmd);
        runStyled(cmd);
        await wait(reduce ? 0 : 500);
      }
      if (!cancelled && !interacted.current) {
        setLines((prev) => [
          ...prev,
          {
            id: ++uid,
            kind: "out",
            content: (
              <span className="text-subtle">
                # your turn → type <span className="text-accent">help</span> (or try <span className="text-amber">sudo hire-me</span>)
              </span>
            ),
          },
        ]);
      }
    })();

    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
    // run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus({ preventScroll: true });
  }, [autoFocus]);

  // Keep the newest output in view — scrolls the terminal only, never the page
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines, typing, pending, busy, editor]);

  const takeOver = () => {
    if (!interacted.current) {
      interacted.current = true;
      setTyping("");
      session.load().catch(() => {}); // warm up; a failure is reported when a command runs
    }
  };

  const onKeyDown = (e) => {
    takeOver();
    const { history } = session;
    if (e.ctrlKey && !e.shiftKey && e.key === "c") {
      if (e.target.selectionStart !== e.target.selectionEnd || window.getSelection()?.toString()) return; // copy
      e.preventDefault();
      interrupt();
    } else if (e.ctrlKey && e.key === "d") {
      e.preventDefault();
      if (!value && !busy) endOfInput();
    } else if (e.ctrlKey && e.key === "u") {
      e.preventDefault();
      setValue("");
    } else if (e.key === "Enter") {
      if (busy) return;
      submit(value);
      setValue("");
      setCursor(-1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!history.length) return;
      const next = cursor === -1 ? history.length - 1 : Math.max(0, cursor - 1);
      setCursor(next);
      setValue(history[next]);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (cursor === -1) return;
      const next = cursor + 1;
      if (next >= history.length) {
        setCursor(-1);
        setValue("");
      } else {
        setCursor(next);
        setValue(history[next]);
      }
    } else if (e.key === "Tab") {
      if (e.shiftKey || !value) return; // let keyboard users tab out of an empty prompt
      e.preventDefault();
      if (!busy) complete();
    } else if (e.key === "l" && e.ctrlKey) {
      e.preventDefault();
      setLines([]);
    }
  };

  const closeEditor = () => {
    setEditor(null);
    setTimeout(() => inputRef.current?.focus({ preventScroll: true }));
  };

  const focusInput = () => {
    if (!window.getSelection()?.toString()) inputRef.current?.focus({ preventScroll: true });
  };

  return (
    <div className={`window flex flex-col ${className}`} onClick={focusInput}>
      <div className="window-bar">
        <span className="dots" aria-hidden>
          <i />
          <i />
          <i />
        </span>
        <span className="truncate">{title}</span>
        {!onExit && <span className="ml-auto hidden text-[10px] uppercase tracking-widest text-subtle sm:inline">bash</span>}
      </div>
      {editor && (
        <Editor
          path={editor.path}
          name={editor.name}
          initial={editor.initial}
          onSave={(content) => editor.shell.writeFile(editor.path, content)}
          onClose={closeEditor}
        />
      )}
      <div
        ref={scrollRef}
        hidden={Boolean(editor)}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain whitespace-pre-wrap break-words p-4 font-mono text-[12.5px] leading-relaxed text-ink sm:text-[13px]"
        role="log"
        aria-live="polite"
      >
        <p className="text-subtle">ganesh-os 2.0 · type `help` · tab completes · edits stay in this tab</p>
        {lines.map((line) =>
          line.kind === "cmd" ? (
            <div key={line.id} className="mt-3 flex">
              <Prompt path={line.path} />
              <span className="min-w-0">{line.content}</span>
            </div>
          ) : line.kind === "raw" ? (
            <div key={line.id}>{line.content || " "}</div>
          ) : (
            <div key={line.id} className="mt-1 text-ink/90">
              {line.content}
            </div>
          ),
        )}
        <label className={`flex items-center ${pending || busy ? "" : "mt-3"}`}>
          {pending ? pending.kind === "script" && <span className="text-subtle">&gt;&nbsp;</span> : !busy && <Prompt path={cwd} />}
          <span className="sr-only">Terminal command</span>
          <span className="relative flex-1">
            {typing && (
              <span aria-hidden className="pointer-events-none absolute inset-0">
                {typing}
                <span className="cursor" />
              </span>
            )}
            <input
              ref={inputRef}
              value={value}
              onChange={(e) => {
                takeOver();
                setValue(e.target.value);
              }}
              onKeyDown={onKeyDown}
              onFocus={takeOver}
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              className={`w-full bg-transparent text-base caret-accent outline-none sm:text-[13px] ${typing ? "opacity-0" : ""}`}
              aria-label="Type a command, for example help"
            />
          </span>
        </label>
        {(busy || pending) && (
          <p className="mt-2 flex flex-wrap items-center gap-x-3 text-[11px] text-subtle">
            {pending?.kind === "stdin" && !/^read\b/.test(pending.command) && (
              <button type="button" className="hover:text-accent" onClick={endOfInput}>
                ^D finish input
              </button>
            )}
            <button type="button" className="hover:text-accent" onClick={interrupt}>
              ^C {busy ? "stop" : "cancel"}
            </button>
          </p>
        )}
      </div>
    </div>
  );
}
