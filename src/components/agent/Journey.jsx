"use client";
import { useEffect, useRef } from "react";
import Image from "next/image";
import { profile, caseStudies } from "@/data/portfolio";
import { track } from "./track.js";

/** The case studies as one long line that a signal travels along. Sideways on large screens, downwards on small ones. */
export default function Journey() {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    const strip = el.querySelector(".pv-strip");
    const stops = [...el.querySelectorAll("[data-stop]")];
    const wide = matchMedia("(min-width: 900px) and (min-height: 560px) and (prefers-reduced-motion: no-preference)");
    const lit = stops.map(() => null);
    let sideways = false;
    let length = 0; // how far the strip has to travel
    let reach = 0; // the line on screen where a stop lights up
    let at = []; // where each stop is when nothing has moved
    let moved = 0;

    const measure = (y) => {
      const screen = document.documentElement.clientWidth;
      sideways = wide.matches;
      length = strip.scrollWidth - screen;
      reach = sideways ? screen / 2 : window.innerHeight * 0.62;
      at = stops.map((s) => {
        const r = s.getBoundingClientRect();
        return sideways ? r.left + moved : r.top + y;
      });
      if (!sideways && moved) {
        moved = 0;
        strip.style.transform = "";
      }
    };
    const draw = (p, y) => {
      if (sideways) {
        moved = p * length;
        strip.style.transform = `translate3d(${(-moved).toFixed(1)}px, 0, 0)`;
      }
      at.forEach((place, i) => {
        const on = place - (sideways ? moved : y) <= reach;
        if (on !== lit[i]) stops[i].classList.toggle("is-lit", (lit[i] = on));
      });
    };
    return track(el, "pin", draw, measure);
  }, []);

  return (
    <section ref={ref} id="work" data-tone="dark" className="pv-work">
      <div className="pv-work-stage">
        <div className="pv-wire" aria-hidden />
        <div className="pv-strip">
          <div className="pv-intro">
            <h2 className="pv-huge">An alarm goes off.</h2>
            <p className="pv-soft">Then what? Follow the line through four systems I built.</p>
          </div>
          {caseStudies.map((c) => (
            <article key={c.title} className="pv-case">
              <h3>{c.title}</h3>
              <ol className="pv-stops" aria-label="How it flows">
                {c.flow.map((stop) => (
                  <li key={stop} data-stop>
                    {stop}
                  </li>
                ))}
              </ol>
              <div className="pv-case-words">
                <p className="pv-soft">{c.problem}</p>
                <div>
                  <p>{c.solution}</p>
                  <p className="pv-impact">{c.impact}</p>
                </div>
              </div>
            </article>
          ))}
          <div className="pv-arrived">
            <p className="pv-huge">Seen.</p>
            <Image src="/images/me/phone.webp" alt={`${profile.name} looking down at a phone`} width={1045} height={1700} unoptimized />
          </div>
        </div>
      </div>
    </section>
  );
}
