"use client";
import { useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";

// The site has two designs: "agent" (the aesthetic one) is the main page, "crazy" lives at /crazy.
// Pages that belong to neither (privacy, terms, 404) follow the visitor's last choice.
export const LOOK_PATHS = { agent: "/", crazy: "/crazy" };
const KEY = "gk-look"; // also read by the pre-paint script in app/layout.js

const listeners = new Set();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

let memory = null;
function savedLook() {
  if (memory) return memory;
  try {
    return localStorage.getItem(KEY) === "crazy" ? "crazy" : "agent";
  } catch {
    return "agent";
  }
}

export function rememberLook(look) {
  memory = look;
  try {
    localStorage.setItem(KEY, look);
  } catch {
    // storage blocked: the choice still lasts until the page is closed
  }
  emit();
}

export function useLook() {
  const pathname = usePathname();
  const saved = useSyncExternalStore(subscribe, savedLook, () => "agent");
  if (pathname === LOOK_PATHS.agent) return "agent";
  return pathname === LOOK_PATHS.crazy ? "crazy" : saved;
}

/** Ask <LookChrome> to change design. Works from anywhere, including the terminal. */
export const switchLook = (look) => window.dispatchEvent(new CustomEvent("switch-look", { detail: look }));
