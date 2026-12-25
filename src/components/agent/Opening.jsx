"use client";
import { useEffect, useRef } from "react";
import Image from "next/image";
import { profile, experience, RESUME_PATH } from "@/data/portfolio";
import { clamp, follow, track, writer } from "./track.js";

const [FIRST] = profile.name.split(" ");
const job = experience.find((j) => j.current);
const STATEMENT = [
  { text: "When a fire, door or ATM alarm goes off, somebody has to see it.", className: "pv-first" },
  { text: "I build the systems that make sure they do.", className: "pv-second" },
];

const easeOut = (t) => 1 - (1 - t) ** 3;
// Where the body is inside the photo, as shares of its width and height: left, right, top
const BODY = [0.03, 0.97, 0.01];
const EYES = [0.452, 0.19];
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export default function Opening() {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    const words = [...el.querySelectorAll("[data-word]")];
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const set = writer(el);
    const head = document.querySelector(".pv-head");
    const setHead = head && writer(head);
    const setWord = words.map(writer);
    let frame = 0;
    let then = 0;
    let end = Infinity; // where this section has left the screen
    let m = 0;
    let mx = 0;
    let tx = 0;

    // The lens that shows the robot inside: follows the mouse, or a finger
    const portrait = el.querySelector(".pv-portrait");
    const setLens = writer(portrait);
    const lens = { x: EYES[0], y: EYES[1], open: 0 };
    let pointer = null; // last position on screen, kept so the lens stays right while the page scrolls
    let demo = 0; // start time of the short hint after loading
    let release = 0;

    const drawLens = (now, ms) => {
      const box = portrait.getBoundingClientRect();
      let goal = null;
      if (pointer) {
        const x = (pointer.x - box.left) / box.width;
        const y = (pointer.y - box.top) / box.height;
        if (x > BODY[0] && x < BODY[1] && y > BODY[2] && y < 1) goal = [x, y];
      } else if (demo) {
        const t = (now - demo) / 2600;
        if (t < 1) goal = [EYES[0] + 0.05 * Math.sin(t * 6), EYES[1] + 0.42 * ease(clamp((t - 0.35) / 0.65))];
        else demo = 0;
      }
      if (goal) {
        const k = calm || lens.open < 0.02 ? 1 : follow(ms, 61);
        lens.x += (goal[0] - lens.x) * k;
        lens.y += (goal[1] - lens.y) * k;
      }
      lens.open += ((goal ? 1 : 0) - lens.open) * (calm ? 1 : follow(ms, 120));
      if (!goal && lens.open < 0.004) lens.open = 0;
      setLens("--lx", `${(lens.x * 100).toFixed(2)}%`);
      setLens("--ly", `${(lens.y * 100).toFixed(2)}%`);
      setLens("--lo", easeOut(lens.open).toFixed(4));
      setLens("--seen", lens.open > 0 ? "visible" : "hidden");
      const still = goal
        ? lens.open > 0.998 && Math.abs(goal[0] - lens.x) + Math.abs(goal[1] - lens.y) < 0.0005
        : lens.open === 0;
      return demo > 0 || !still;
    };

    // Pointer: the lens and the slight sway. Rests when nothing moves or the section is off screen
    const draw = (now) => {
      const ms = then ? now - then : 16.7;
      const moving = drawLens(now, ms);
      mx += (tx - mx) * follow(ms, 230);
      if (Math.abs(tx - mx) < 0.001) mx = tx;
      set("--x", calm ? "0" : (mx * (1 - m)).toFixed(4));
      const go = (moving || mx !== tx) && window.scrollY < end;
      then = go ? now : 0;
      frame = go ? requestAnimationFrame(draw) : 0;
    };
    const wake = () => {
      if (window.scrollY < end) frame ||= requestAnimationFrame(draw);
    };
    // Scroll: the blue field folds into a picture and the words light up
    const fold = (p) => {
      m = ease(clamp(p / 0.55));
      set("--m", m.toFixed(4));
      setHead?.("--m", m.toFixed(4)); // the menu changes colour with it
      const read = clamp((p - 0.42) / 0.5) * (words.length + 3);
      setWord.forEach((write, i) => write("opacity", (0.1 + 0.9 * clamp((read - i) / 3)).toFixed(3)));
      if (pointer || lens.open || mx) wake();
    };
    const stop = track(el, "pin", fold, (y) => (end = el.getBoundingClientRect().bottom + y));
    const onPointer = (e) => {
      clearTimeout(release);
      clearTimeout(hint);
      demo = 0;
      pointer = { x: e.clientX, y: e.clientY };
      if (e.pointerType === "mouse") tx = (e.clientX / window.innerWidth) * 2 - 1;
      wake();
    };
    const close = () => {
      pointer = null;
      wake();
    };
    // A finger leaves nothing hovering, so a tap keeps the lens open for a moment
    const onLift = (e) => {
      if (e.pointerType !== "mouse") release = setTimeout(close, 1400);
    };
    const hint = setTimeout(() => {
      if (calm || window.scrollY > 40) return;
      demo = performance.now();
      wake();
    }, 1900);
    const listeners = [
      [window, "pointermove", onPointer],
      [window, "pointerdown", onPointer],
      [window, "pointerup", onLift],
      [window, "pointercancel", onLift],
      [document.documentElement, "pointerleave", (e) => e.pointerType === "mouse" && close()],
    ];
    wake();
    listeners.forEach(([on, type, fn]) => on.addEventListener(type, fn, { passive: true }));
    return () => {
      stop();
      cancelAnimationFrame(frame);
      clearTimeout(release);
      clearTimeout(hint);
      listeners.forEach(([on, type, fn]) => on.removeEventListener(type, fn));
    };
  }, []);

  return (
    <section ref={ref} id="home" data-tone="mix" className="pv-open">
      <div className="pv-stage">
        <p className="pv-statement">
          {STATEMENT.map(({ text, className }) => (
            <span key={className} className={className}>
              {text.split(" ").map((word, i) => (
                <span key={i} data-word>
                  {word}{" "}
                </span>
              ))}
            </span>
          ))}
        </p>

        <div className="pv-field">
          <h1 className="pv-name" aria-label={profile.name}>
            {[...FIRST].map((c, i) => (
              <span key={i} className="pv-letter" style={{ "--i": i }} aria-hidden>
                {c}
              </span>
            ))}
          </h1>
          <div className="pv-portrait">
            <Image src="/images/me/hero.webp" alt={`${profile.name}, arms crossed in a dark polo shirt, looking into the camera`} width={860} height={1140} preload unoptimized />
            <div className="pv-lens" aria-hidden>
              <Image src="/images/me/robot.webp" alt="" width={1290} height={1710} loading="eager" unoptimized />
            </div>
            <span className="pv-ring" aria-hidden />
          </div>
          <div className="pv-foot">
            <p className="pv-line">
              I make sure the alarm <em>gets through.</em>
            </p>
            <div className="pv-side">
              <p>
                {job.role}
                <br />
                {job.company}
              </p>
              <a href={RESUME_PATH} download className="pv-button">
                Download resume
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
