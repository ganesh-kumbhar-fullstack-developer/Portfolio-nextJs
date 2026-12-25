"use client";
import { useEffect, useRef, useState } from "react";
import { displayPath } from "./shell/session.js";

const KEY = "rounded border border-line-2 px-2 py-1 hover:border-accent hover:text-accent";

/** nano-style editor. Saves into the in-memory filesystem only. */
export default function Editor({ path, name, initial, onSave, onClose }) {
  const [text, setText] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [status, setStatus] = useState(name === "nano" ? "" : `${name} opens this nano-style editor`);
  const [confirming, setConfirming] = useState(false);
  const areaRef = useRef(null);
  const dirty = text !== saved;

  useEffect(() => {
    areaRef.current?.focus({ preventScroll: true });
    areaRef.current?.setSelectionRange(0, 0);
  }, []);

  const save = async () => {
    // Like nano, end the file with a newline
    const content = text && !text.endsWith("\n") ? `${text}\n` : text;
    try {
      await onSave(content);
    } catch (err) {
      setStatus(`Error writing file: ${err.message}`);
      return false;
    }
    setSaved(text);
    setStatus(`Wrote ${content.split("\n").length - 1} lines (this page only)`);
    return true;
  };
  const exit = () => (dirty ? setConfirming(true) : onClose());
  const saveAndExit = async () => {
    if (await save()) onClose();
    else setConfirming(false);
  };
  const resume = () => {
    setConfirming(false);
    areaRef.current?.focus({ preventScroll: true });
  };

  const onKeyDown = (e) => {
    if (e.key === "Escape") {
      e.stopPropagation(); // Esc would otherwise close the surrounding dialog
      if (confirming) resume();
      return;
    }
    if (confirming) {
      const key = e.key.toLowerCase();
      if (key === "y" || key === "n") {
        e.preventDefault();
        if (key === "y") saveAndExit();
        else onClose();
      }
      return;
    }
    if (!e.ctrlKey && !e.metaKey) return;
    const key = e.key.toLowerCase();
    if (key === "s" || key === "o") {
      e.preventDefault();
      save();
    } else if (key === "x" && e.ctrlKey && areaRef.current.selectionStart === areaRef.current.selectionEnd) {
      e.preventDefault(); // with text selected, Ctrl+X stays "cut"
      exit();
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col font-mono text-[13px]" onKeyDown={onKeyDown} onClick={(e) => e.stopPropagation()}>
      <p className="truncate border-b border-line px-4 py-1.5 text-xs text-muted">
        {displayPath(path)} {dirty && <span className="text-amber">modified</span>}
      </p>
      <textarea
        ref={areaRef}
        value={text}
        readOnly={confirming}
        onChange={(e) => setText(e.target.value)}
        spellCheck={false}
        autoCapitalize="off"
        autoComplete="off"
        aria-label={`Editing ${displayPath(path)}`}
        className="min-h-0 w-full flex-1 resize-none overscroll-contain bg-transparent p-4 text-base leading-relaxed text-ink caret-accent outline-none sm:text-[13px]"
      />
      <div className="flex flex-wrap items-center gap-2 border-t border-line px-4 py-2 text-xs text-muted">
        {confirming ? (
          <>
            <span className="text-amber">Save changes?</span>
            <button type="button" autoFocus className={KEY} onClick={saveAndExit}>Y yes</button>
            <button type="button" className={KEY} onClick={onClose}>N no</button>
            <button type="button" className={KEY} onClick={resume}>Esc cancel</button>
          </>
        ) : (
          <>
            <button type="button" className={KEY} onClick={save}>^S save</button>
            <button type="button" className={KEY} onClick={exit}>^X exit</button>
            <span role="status" className="min-w-0 truncate">{status}</span>
          </>
        )}
      </div>
    </div>
  );
}
