const MAX_CHARS = 40_000;

const COLORS = {
  30: "text-subtle", 31: "text-danger", 32: "text-accent", 33: "text-amber", 34: "text-cyan", 35: "text-amber", 36: "text-cyan", 37: "text-ink",
  90: "text-subtle", 91: "text-danger", 92: "text-accent", 93: "text-amber", 94: "text-cyan", 95: "text-amber", 96: "text-cyan", 97: "text-ink",
};

const LINK = /(https?:\/\/[^\s"'<>)]+|[\w.+-]+@[\w-]+\.[\w.-]*\w)/;

const linkify = (text) =>
  text.split(LINK).map((part, i) =>
    i % 2 ? (
      <a
        key={i}
        href={part.startsWith("http") ? part : `mailto:${part}`}
        target={part.startsWith("http") ? "_blank" : undefined}
        rel="noopener noreferrer"
        className="underline decoration-accent/40 hover:text-accent"
      >
        {part}
      </a>
    ) : (
      part
    ),
  );

/** Turns ANSI colour codes into styled spans and drops every other escape sequence. */
function ansi(text) {
  const spans = [];
  let color = "";
  let bold = false;
  // Even entries are text, odd entries are the parameters of a colour sequence
  text
    .replace(/\x1b\[[\d;?]*[A-LN-Za-ln-z]/g, "")
    .split(/\x1b\[([\d;]*)m/)
    .forEach((part, i) => {
      if (i % 2) {
        for (const code of part.split(";").map(Number)) {
          if (code === 0) [color, bold] = ["", false];
          else if (code === 1) bold = true;
          else if (code === 22) bold = false;
          else if (code === 39) color = "";
          else if (COLORS[code]) color = COLORS[code];
        }
      } else if (part) {
        spans.push(
          <span key={i} className={`${color} ${bold ? "font-bold" : ""}`}>
            {linkify(part)}
          </span>,
        );
      }
    });
  return spans;
}

export default function Output({ text, error = false }) {
  const clipped = text.length > MAX_CHARS;
  const shown = (clipped ? text.slice(0, MAX_CHARS) : text).replace(/\n$/, "");
  return (
    <div className={error ? "text-danger" : ""}>
      {ansi(shown)}
      {clipped && <p className="text-subtle">… output truncated ({text.length.toLocaleString("en-US")} characters)</p>}
    </div>
  );
}
