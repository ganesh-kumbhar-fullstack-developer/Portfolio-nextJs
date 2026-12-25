"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import LookSwitch from "@/components/look/LookSwitch.jsx";
import { navItems, profile, RESUME_PATH } from "@/data/portfolio";
import "./agent.css";

// In the order this page tells them; the short list is for wide screens
const LINKS = ["about", "work", "experience", "skills", "education", "contact"].map((id) => navItems.find((n) => n.id === id));
const MAIN = LINKS.filter((n) => !["about", "education"].includes(n.id));

export default function AgentNav() {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const pathname = usePathname();

  // Take the ink or paper colour that reads best on whatever section is underneath
  useEffect(() => {
    const head = ref.current;
    let last = window.scrollY;
    const read = () => {
      const line = head.offsetHeight / 2;
      const under = [...document.querySelectorAll("main [data-tone]")].findLast((s) => {
        const r = s.getBoundingClientRect();
        return r.top <= line && r.bottom > line;
      });
      const tone = under?.dataset.tone;
      const y = window.scrollY;
      if (!tone || tone === "mix" || y < last - 2) head.classList.remove("is-away");
      else if (y > last + 2) head.classList.add("is-away");
      last = y;
      head.dataset.on = tone ?? "dark";
    };
    // Scroll events come once per frame, before anything is drawn, so reading here is free
    const first = requestAnimationFrame(read);
    window.addEventListener("scroll", read, { passive: true });
    window.addEventListener("resize", read);
    return () => {
      cancelAnimationFrame(first);
      window.removeEventListener("scroll", read);
      window.removeEventListener("resize", read);
    };
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  return (
    <header ref={ref} className={`pv-head ${open ? "is-open" : ""} ${pathname === "/" ? "" : "is-plain"}`}>
      <Link href="/#home" onClick={() => setOpen(false)}>
        {profile.name}
      </Link>
      <nav aria-label="Primary">
        {MAIN.map(({ id, label }) => (
          <Link key={id} href={`/#${id}`} className="pv-only-wide">
            {label}
          </Link>
        ))}
        <LookSwitch to="crazy" className="pv-switch" />
        <button type="button" className="pv-menu-button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="agent-menu">
          {open ? "Close" : "Menu"}
        </button>
      </nav>
      {open && (
        <nav id="agent-menu" aria-label="Mobile" className="pv-menu">
          {LINKS.map(({ id, label }) => (
            <Link key={id} href={`/#${id}`} onClick={() => setOpen(false)}>
              {label}
            </Link>
          ))}
          <a href={RESUME_PATH} download onClick={() => setOpen(false)}>
            Resume
          </a>
        </nav>
      )}
    </header>
  );
}
