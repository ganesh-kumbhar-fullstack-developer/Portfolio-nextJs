"use client";
import { useEffect, useRef } from "react";
import { track, writer } from "./track.js";

/** A section whose scroll progress is available to CSS as --p, from 0 to 1. */
export default function Scene({ mode = "pass", tone = "light", className, children, ...props }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    const set = writer(el);
    return track(el, mode, (p) => set("--p", p.toFixed(4)));
  }, [mode]);
  return (
    <section ref={ref} data-tone={tone} className={className} {...props}>
      {children}
    </section>
  );
}
