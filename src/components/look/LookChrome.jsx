"use client";
import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { LOOK_PATHS, rememberLook, useLook } from "@/lib/look";

const FADE_MS = 280; // matches the html::after transition in globals.css

/** The section currently crossing the middle of the screen, so a switch can keep your place. */
function currentSection() {
  const middle = window.innerHeight / 2;
  const here = [...document.querySelectorAll("main section[id]")].find((s) => {
    const r = s.getBoundingClientRect();
    return r.top <= middle && r.bottom > middle;
  });
  return here && here.id !== "home" ? `#${here.id}` : "";
}

/** Renders the header, footer and effects of the active design, and performs the switch. */
export default function LookChrome({ crazyTop, crazyBottom, agentTop, agentBottom, children }) {
  const look = useLook();
  const pathname = usePathname();
  const router = useRouter();
  const previous = useRef(look);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.look = look;
    if (Object.values(LOOK_PATHS).includes(pathname)) rememberLook(look);
    // Coming back to the crazy design should not replay its boot screen
    if (previous.current === "crazy" && look === "agent") root.classList.add("booted");
    previous.current = look;
    const t = setTimeout(() => delete root.dataset.switching, 60);
    return () => clearTimeout(t);
  }, [look, pathname]);

  useEffect(() => {
    let timer = 0;
    const onSwitch = ({ detail: next }) => {
      const root = document.documentElement;
      if (next === root.dataset.look) return;
      if (!Object.values(LOOK_PATHS).includes(window.location.pathname)) {
        rememberLook(next); // privacy / terms: restyle in place
        return;
      }
      const target = LOOK_PATHS[next] + currentSection();
      root.dataset.switching = "";
      clearTimeout(timer);
      timer = setTimeout(() => {
        router.push(target);
        // never leave the veil up if navigation fails
        timer = setTimeout(() => delete root.dataset.switching, 4000);
      }, FADE_MS);
    };
    window.addEventListener("switch-look", onSwitch);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("switch-look", onSwitch);
    };
  }, [router]);

  useEffect(() => {
    router.prefetch(LOOK_PATHS[look === "crazy" ? "agent" : "crazy"]);
  }, [look, router]);

  const crazy = look === "crazy";
  return (
    <>
      <div className={crazy ? "chrome-crazy" : undefined}>{crazy ? crazyTop : agentTop}</div>
      {children}
      <div className={crazy ? "chrome-crazy" : undefined}>{crazy ? crazyBottom : agentBottom}</div>
    </>
  );
}
