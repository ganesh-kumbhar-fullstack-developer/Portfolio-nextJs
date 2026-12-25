export const clamp = (v) => Math.min(1, Math.max(0, v));

/** Sets a style only when it really changes, so the browser never restyles for nothing. */
export function writer(el) {
  const last = {};
  return (name, value) => {
    if (last[name] === value) return;
    last[name] = value;
    el.style.setProperty(name, value);
  };
}

/** How far to move towards a target in `ms`, so motion feels the same at 30, 60 or 120 frames a second. */
export const follow = (ms, speed = 95) => 1 - Math.exp(-Math.min(ms, 64) / speed);

// One loop for the whole page. Positions are measured once and again only when the layout changes.
const items = new Set();
let frame = 0;
let then = 0;
let stale = true;
let observer;

const wake = () => {
  frame ||= requestAnimationFrame(tick);
};
const remeasure = () => {
  stale = true;
  wake();
};

function tick(now) {
  const y = window.scrollY;
  const vh = window.innerHeight;
  if (stale) {
    stale = false;
    for (const it of items) {
      const r = it.el.getBoundingClientRect();
      it.top = r.top + y;
      it.height = r.height;
      it.measure?.(y);
    }
  }
  const k = follow(then ? now - then : 16.7);
  let moving = false;
  for (const it of items) {
    const top = it.top - y;
    const target = clamp(it.mode === "pin" ? -top / Math.max(1, it.height - vh) : (vh - top) / (it.height + vh));
    const near = top < vh * 1.2 && top + it.height > vh * -0.2;
    if (near !== it.near) {
      it.near = near;
      it.el.classList.toggle("is-near", near);
    }
    // Get pictures ready well before they are needed, so they never hold up a frame
    if (!it.ready && top < vh * 3 && top + it.height > vh * -2) {
      it.ready = true;
      it.el.querySelectorAll("img").forEach((img) => {
        img.loading = "eager";
        img.decode?.().catch(() => {});
      });
    }
    if (!near && it.p === target) continue;
    it.p = it.calm || it.p < 0 || !near ? target : it.p + (target - it.p) * k;
    if (Math.abs(target - it.p) < 0.0004) it.p = target;
    it.draw(it.p, y);
    if (it.p !== target) moving = true;
  }
  then = moving ? now : 0;
  frame = moving ? requestAnimationFrame(tick) : 0;
}

/**
 * Follows an element through the page and hands its smoothed progress (0 to 1) to `draw`.
 * mode "pin":  0 when it reaches the top of the screen, 1 when its end reaches the bottom.
 * mode "pass": 0 when it enters from below, 1 when it has left at the top.
 * `measure` runs whenever the layout has changed. Returns a function that stops it.
 */
export function track(el, mode, draw, measure) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const item = { el, mode, draw, measure, calm, p: -1, near: false, ready: false, top: 0, height: 0 };
  if (!items.size) {
    observer = new ResizeObserver(remeasure);
    observer.observe(document.body);
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("resize", remeasure);
    document.fonts?.ready.then(remeasure);
  }
  items.add(item);
  observer.observe(el);
  remeasure();
  return () => {
    items.delete(item);
    observer.unobserve(el);
    if (items.size) return;
    cancelAnimationFrame(frame);
    frame = 0;
    then = 0;
    observer.disconnect();
    window.removeEventListener("scroll", wake);
    window.removeEventListener("resize", remeasure);
  };
}
