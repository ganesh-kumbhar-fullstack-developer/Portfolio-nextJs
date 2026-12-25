import { switchLook } from "@/lib/look";
import {
  profile,
  experience,
  caseStudies,
  skillGroups,
  education,
  certifications,
  socials,
  RESUME_PATH,
} from "@/data/portfolio";

const A = ({ children }) => <span className="text-accent">{children}</span>;
const C = ({ children }) => <span className="text-cyan">{children}</span>;
const Y = ({ children }) => <span className="text-amber">{children}</span>;
const M = ({ children }) => <span className="text-muted">{children}</span>;

const SECTIONS = ["home", "about", "experience", "work", "skills", "education", "contact"];

export const HELP = [
  ["whoami", "who is this guy?"],
  ["about", "short summary"],
  ["experience", "where I've worked"],
  ["work", "engineering case studies"],
  ["skills", "the toolbox"],
  ["education", "degree, achievements"],
  ["certs", "certifications"],
  ["contact", "ways to reach me"],
  ["resume", "download my resume"],
  ["neofetch", "system info"],
  ["open <section>", "jump to a section"],
  ["theme", "switch between crazy and aesthetic"],
  ["sudo hire-me", "you know you want to"],
];

const LINUX_HELP = [
  ["files", "ls cd pwd cat touch mkdir cp mv rm ln find tree stat chmod du tar gzip"],
  ["edit", "nano vim, or echo hi > file"],
  ["text", "grep sed awk sort uniq cut tr head tail wc diff jq xargs"],
  ["system", "ps top df free uname uptime id env history date cal bc"],
  ["shell", "pipes | redirects > >> && || variables loops functions aliases *.txt"],
];

export const COMMAND_NAMES = [...HELP.map(([c]) => c.split(" ")[0]), "github", "linkedin", "socials"];

/** Page section a word refers to, or null. */
export function sectionId(word) {
  const target = word.replace(/^[~/.]+/, "").replace(/\/$/, "").toLowerCase();
  const id = target === "projects" ? "work" : target === "exp" ? "experience" : target;
  return SECTIONS.includes(id) ? id : null;
}

function list(items) {
  return (
    <ul className="space-y-0.5">
      {items.map((it, i) => (
        <li key={i}>{it}</li>
      ))}
    </ul>
  );
}

/**
 * Styled portfolio commands. Returns a ReactNode, null (handled, nothing to print) or
 * undefined when the line should go to the real shell instead.
 * `ctx`: { navigate, exit, close }.
 */
export function runPortfolioCommand(input, ctx) {
  const [cmd, ...args] = input.trim().split(/\s+/);
  const arg = args.join(" ");
  const name = cmd.toLowerCase();
  if (args.length && !["open", "theme"].includes(name) && !(name === "sudo" && /^hire(-?me)?$/i.test(arg))) return undefined;

  switch (name) {
    case "help":
      return (
        <div className="space-y-3">
          {[
            ["about me:", HELP],
            ["linux (man <command> for details):", LINUX_HELP],
          ].map(([title, rows]) => (
            <div key={title}>
              <p className="mb-1">
                <M>{title}</M>
              </p>
              <div className="grid grid-cols-[minmax(5rem,auto)_1fr] gap-x-4">
                {rows.map(([c, d]) => (
                  <div key={c} className="contents">
                    <A>{c}</A>
                    <M>{d}</M>
                  </div>
                ))}
              </div>
            </div>
          ))}
          <p>
            <M>edit anything you like: files live in this tab only, and a refresh resets them.</M>
          </p>
        </div>
      );

    case "whoami":
      return (
        <p>
          <A>{profile.name.toLowerCase()}</A> — {profile.title.toLowerCase()} ({profile.focus.toLowerCase()}).{" "}
          <M>~2 yrs shipping production systems from {profile.location.split(",")[0]}.</M>
        </p>
      );

    case "about":
      return <p className="max-w-prose">{profile.summary}</p>;

    case "experience":
    case "exp":
      return (
        <div className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
          {experience.map((j) => (
            <div key={j.company} className="contents">
              <Y>{j.period}</Y>
              <span>
                <A>{j.role}</A> <M>@</M> {j.company}
                {j.current && <C> [current]</C>}
              </span>
            </div>
          ))}
        </div>
      );

    case "work":
    case "projects":
      return list(
        caseStudies.map((s, i) => (
          <>
            <M>{String(i + 1).padStart(2, "0")}.</M> <A>{s.title}</A> <M>— {s.impact}</M>
          </>
        )),
      );

    case "skills":
      return (
        <div className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-0.5">
          {skillGroups.map((g) => (
            <div key={g.title} className="contents">
              <C>{g.title.toLowerCase()}</C>
              <span>{g.items.join(", ")}</span>
            </div>
          ))}
        </div>
      );

    case "education":
    case "edu":
      return (
        <p>
          <A>{education.degree}</A>
          <br />
          {education.institution} <M>· {education.period} · {education.grade}</M>
        </p>
      );

    case "certs":
      return list(
        certifications.map((c) => (
          <>
            <M>-r--r--r--</M> <C>{c.provider.toLowerCase()}</C>{" "}
            <a href={c.href} target="_blank" rel="noopener noreferrer" className="underline decoration-accent/40 hover:text-accent">
              {c.title}
            </a>
          </>
        )),
      );

    case "contact":
      return list([
        <>
          <C>email </C>{" "}
          <a className="text-accent hover:underline" href={`mailto:${profile.email}`}>
            {profile.email}
          </a>
        </>,
        <>
          <C>phone </C> {profile.phone}
        </>,
        ...socials.map((s) => (
          <>
            <C>{s.name.toLowerCase().padEnd(6, " ")}</C>{" "}
            <a className="hover:text-accent" href={s.href} target="_blank" rel="noopener noreferrer">
              {s.href.replace("https://", "")}
            </a>
          </>
        )),
      ]);

    case "socials":
      return runPortfolioCommand("contact", ctx);

    case "github":
    case "linkedin": {
      const s = socials.find((x) => x.name.toLowerCase() === cmd.toLowerCase());
      window.open(s.href, "_blank", "noopener");
      return <M>opening {s.href} …</M>;
    }

    case "resume": {
      const a = document.createElement("a");
      a.href = RESUME_PATH;
      a.download = "";
      a.click();
      return (
        <p>
          <A>✓</A> downloading resume.pdf <M>— thanks for your interest!</M>
        </p>
      );
    }

    case "neofetch":
      return (
        <div className="flex gap-4">
          <pre className="hidden whitespace-pre text-[10px] leading-[1.15] text-accent sm:block">{` ██████╗ ██╗  ██╗
██╔════╝ ██║ ██╔╝
██║  ███╗█████╔╝
██║   ██║██╔═██╗
╚██████╔╝██║  ██╗
 ╚═════╝ ╚═╝  ╚═╝`}</pre>
          <div>
            <p>
              <A>ganesh</A>@<A>kumbhar</A>
            </p>
            <p>
              <C>role</C>: {profile.title}
            </p>
            <p>
              <C>host</C>: {profile.currentCompany}
            </p>
            <p>
              <C>uptime</C>: ~2 years
            </p>
            <p>
              <C>stack</C>: {profile.stack}
            </p>
            <p>
              <C>loc</C>: {profile.location}
            </p>
          </div>
        </div>
      );

    case "open": {
      if (!arg) return <M>usage: open &lt;section&gt; — {SECTIONS.join(", ")}</M>;
      const id = sectionId(arg);
      if (!id) return <span className="text-danger">open: no such section: {arg}. try: {SECTIONS.join(", ")}</span>;
      ctx.navigate(id);
      return <M>→ {id}</M>;
    }

    case "theme": {
      const now = document.documentElement.dataset.look;
      const next = /^(aesthetic|agent)$/i.test(arg) ? "agent" : /^crazy$/i.test(arg) ? "crazy" : now === "crazy" ? "agent" : "crazy";
      if (arg && !/^(aesthetic|agent|crazy)$/i.test(arg)) return <M>usage: theme [crazy | aesthetic]</M>;
      if (next === now) return <M>already there.</M>;
      ctx.close?.();
      switchLook(next);
      return <M>switching to {next === "crazy" ? "crazy" : "aesthetic"}…</M>;
    }

    case "sudo":
      if (!arg) return undefined;
      setTimeout(() => {
        window.location.href = `mailto:${profile.email}?subject=${encodeURIComponent("Let's talk about a role")}`;
      }, 900);
      return (
        <div>
          <p>
            <M>[sudo] password for recruiter:</M> ********
          </p>
          <p>
            <A>✓ access granted.</A> excellent decision. opening your mail client…
          </p>
        </div>
      );

    case "exit":
      if (ctx.exit) {
        ctx.exit();
        return null;
      }
      return <M>there is no escape. but `contact` works.</M>;

    case "hack":
    case "matrix":
      return <A>wake up, recruiter… the matrix has you. follow the white rabbit → `sudo hire-me`</A>;

    default:
      return undefined;
  }
}
