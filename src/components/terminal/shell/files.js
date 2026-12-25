import {
  profile,
  experience,
  caseStudies,
  skillGroups,
  education,
  achievements,
  certifications,
  socials,
  RESUME_PATH,
  SITE_URL,
} from "@/data/portfolio";
import { HOME } from "./session.js";

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const caseStudyFile = (s) => `# ${s.title}
tag: ${s.tag}

problem:  ${s.problem}
solution: ${s.solution}
flow:     ${s.flow.join(" -> ")}
impact:   ${s.impact}
stack:    ${s.stack.join(", ")}
`;

/** Plain-text versions of the portfolio commands, so they work in pipes and scripts. */
export const PORTFOLIO_TEXT = {
  about: `${profile.name} - ${profile.title} (${profile.focus})\n${profile.location}\n\n${profile.summary}\n`,
  experience: experience
    .map((j) => `[${j.period}] ${j.role} @ ${j.company}\n${j.highlights.map((h) => `  - ${h.title}: ${h.text}`).join("\n")}\n`)
    .join("\n"),
  work: caseStudies.map((s, i) => `${String(i + 1).padStart(2, "0")}. ${s.title} - ${s.impact}\n`).join(""),
  skills: `${JSON.stringify(Object.fromEntries(skillGroups.map((g) => [g.title, g.items])), null, 2)}\n`,
  education: `${education.degree}\n${education.institution}\n${education.period} - ${education.grade}\n\n${achievements.map((a) => `- ${a}\n`).join("")}`,
  certs: certifications.map((c) => `${c.provider}: ${c.title} - ${c.href}\n`).join(""),
  contact: `email: ${profile.email}\nphone: ${profile.phone}\n${socials.map((s) => `${s.name.toLowerCase()}: ${s.href}\n`).join("")}`,
};

export function initialFiles() {
  const mtime = new Date();
  const home = {
    "README.md": `# ganesh-os

A real shell running on an in-memory filesystem in your browser tab.
Create, edit, move or delete anything: nothing leaves this page,
and a refresh puts everything back.

Try:
  tree
  grep -ri rabbitmq .
  cat skills.json | jq '.Databases'
  nano about.txt
`,
    "about.txt": PORTFOLIO_TEXT.about,
    "experience.log": PORTFOLIO_TEXT.experience,
    "skills.json": PORTFOLIO_TEXT.skills,
    "education.txt": PORTFOLIO_TEXT.education,
    "resume.txt": `The PDF is at ${SITE_URL}${RESUME_PATH}\nRun \`resume\` to download it.\n`,
    ".bashrc": "# loaded for show: aliases ll and la are built in\nalias ll='ls -l'\nalias la='ls -A'\n",
  };
  caseStudies.forEach((s, i) => {
    home[`projects/${String(i + 1).padStart(2, "0")}-${slug(s.title)}.md`] = caseStudyFile(s);
  });
  certifications.forEach((c) => {
    home[`certs/${slug(`${c.provider} ${c.title}`)}.txt`] = `${c.title}\n${c.provider}\n${c.href}\n`;
  });

  const files = Object.fromEntries(Object.entries(home).map(([name, content]) => [`${HOME}/${name}`, { content, mtime }]));
  files[`${HOME}/contact.sh`] = {
    content: `#!/bin/bash\ncat <<'EOF'\n${PORTFOLIO_TEXT.contact}EOF\n`,
    mode: 0o755,
    mtime,
  };

  return {
    ...files,
    "/etc/hostname": "ganesh-os\n",
    "/etc/hosts": "127.0.0.1\tlocalhost ganesh-os\n",
    "/etc/passwd": `root:x:0:0:root:/root:/bin/bash\nguest:x:1000:1000:Guest:${HOME}:/bin/bash\n`,
    "/etc/group": "root:x:0:\nguest:x:1000:\n",
    "/etc/os-release": 'NAME="ganesh-os"\nVERSION="2.0"\nID=ganesh-os\nPRETTY_NAME="ganesh-os 2.0 (browser sandbox)"\n',
    "/var/log/syslog": "ganesh-os kernel: sandbox started in browser memory\n",
  };
}
