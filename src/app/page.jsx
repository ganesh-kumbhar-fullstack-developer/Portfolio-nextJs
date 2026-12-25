import Image from "next/image";
import { Archivo, Newsreader } from "next/font/google";
import ContactForm from "@/components/agent/ContactForm.jsx";
import Journey from "@/components/agent/Journey.jsx";
import Opening from "@/components/agent/Opening.jsx";
import Scene from "@/components/agent/Scene.jsx";
import {
  profile,
  heroStats,
  experience,
  sideProjects,
  skillGroups,
  education,
  achievements,
  certifications,
  socials,
  RESUME_PATH,
} from "@/data/portfolio";

// Same fonts as in app/layout.js; declaring them here too preloads them on this page only
const heavy = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-heavy", display: "swap" });
const light = Newsreader({ subsets: ["latin"], axes: ["opsz"], style: ["normal", "italic"], variable: "--font-light", display: "swap" });

export const viewport = { themeColor: "#2438f5", colorScheme: "light" };

const home = sideProjects[0];
const lifted = ["Python", "FastAPI", "RabbitMQ", "PostgreSQL", "React", "Next.js", "Redis", "Docker", "WebSockets"];

export default function AgentPage() {
  return (
    <main id="main" className={`pv ${heavy.variable} ${light.variable}`}>
      <Opening />

      <Scene id="about" mode="pin" tone="dark" className="pv-both">
        <div className="pv-both-stage">
          <Image className="pv-front" src="/images/me/front.webp" alt={`${profile.name} seen from the front, in a mirror`} width={630} height={1500} unoptimized />
          <div className="pv-both-words">
            <h2>
              Front end<span className="sr-only"> and </span>
            </h2>
            <p>React and Next.js screens: admin portals, dashboards and the live alert view that 40+ operators work from.</p>
            <h2 className="pv-second">back end</h2>
            <p>Python and FastAPI services, PostgreSQL schemas and RabbitMQ pipelines that keep going when the load spikes.</p>
          </div>
          <Image className="pv-back" src="/images/me/back.webp" alt={`The back of ${profile.name}'s head and shoulders`} width={826} height={1500} unoptimized />
        </div>
      </Scene>

      <section data-tone="light" className="pv-numbers" aria-label="In numbers">
        <dl>
          {heroStats.map(({ value, label }) => (
            <Scene key={label} tone="light" className="pv-number">
              <dt>{label}</dt>
              <dd>{value}</dd>
            </Scene>
          ))}
        </dl>
      </section>

      <Journey />

      <section id="experience" data-tone="light" className="pv-jobs">
        {experience.map((job, j) => (
          <article key={job.company} className="pv-job">
            <header>
              <h2>{job.company.replace(" Pvt. Ltd.", "").replace(" Corporate Services", "")}</h2>
              <p className="pv-soft">{job.role}</p>
              <p>
                {job.period}
                <br />
                {job.location}
              </p>
            </header>
            <div>
              {job.highlights.map((h, i) => (
                <details key={h.title} name={`job-${j}`} open={i === 0}>
                  <summary>{h.title}</summary>
                  <p>{h.text}</p>
                </details>
              ))}
            </div>
          </article>
        ))}
      </section>

      <Scene mode="pin" tone="light" className="pv-off" aria-label="Offline">
        <div className="pv-off-stage">
          <div className="pv-off-frame">
            <Image src="/images/me/mist.webp" alt={`${profile.name} with arms wide open on a stone wall above misty green hills`} width={2400} height={1800} unoptimized />
          </div>
          <p className="pv-off-word" aria-hidden>
            Offline
          </p>
          <div className="pv-fog" aria-hidden />
          <div className="pv-off-frame" aria-hidden>
            <Image src="/images/me/mist-front.webp" alt="" width={2400} height={1800} unoptimized />
          </div>
          <p className="pv-off-line">The one status I don&apos;t need an alert for.</p>
        </div>
      </Scene>

      <Scene id="skills" tone="dark" className="pv-lift">
        <h2 className="pv-huge">Heavy lifting</h2>
        <div className="pv-lift-stage">
          <div className="pv-bar" aria-hidden>
            <p>
              {[...lifted, ...lifted].map((s, i) => (
                <span key={i}>{s}</span>
              ))}
            </p>
          </div>
          <Image src="/images/me/arms.webp" alt={`${profile.name} standing with arms crossed, in a light polo shirt`} width={820} height={1410} unoptimized />
          <div className="pv-skills">
            {skillGroups.map((g) => (
              <div key={g.title}>
                <h3>{g.title}</h3>
                <p>{g.items.join(", ")}</p>
              </div>
            ))}
          </div>
        </div>
      </Scene>

      <section id="education" data-tone="light" className="pv-more">
        <Scene tone="light" className="pv-home">
          <a href={home.liveUrl} target="_blank" rel="noopener noreferrer" className="pv-shot">
            <Image src={home.image} alt={`The ${home.title} website`} width={1366} height={691} sizes="(min-width: 900px) 60vw, 92vw" />
          </a>
          <div>
            <h2>{home.title}</h2>
            <p>{home.description}</p>
            <p className="pv-links">
              <a href={home.liveUrl} target="_blank" rel="noopener noreferrer">
                Visit the site
              </a>
              <a href={home.githubUrl} target="_blank" rel="noopener noreferrer">
                See the code
              </a>
            </p>
          </div>
        </Scene>
        <div className="pv-study">
          <div>
            <h2>Education</h2>
            <p className="pv-soft">{education.degree}</p>
            <p>
              {education.institution}
              <br />
              {education.period}, {education.grade}
            </p>
            {achievements.map((a) => (
              <p key={a}>{a}</p>
            ))}
          </div>
          <div>
            <h2>Certificates</h2>
            <ul>
              {certifications.map((c) => (
                <li key={c.title}>
                  <a href={c.href} target="_blank" rel="noopener noreferrer">
                    <span>{c.title}</span>
                    <span>{c.provider}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <Scene id="contact" tone="dark" className="pv-contact">
        <div className="pv-hello">
          <h2>Say hello</h2>
          <Image src="/images/me/hello.webp" alt={`${profile.name} in a black shirt, looking into the camera`} width={1132} height={986} unoptimized />
        </div>
        <div data-tone="light" className="pv-desk">
          <div>
            <p className="pv-soft">Have a system that has to keep working? Tell me about it.</p>
            <p className="pv-links">
              <a href={`mailto:${profile.email}`}>{profile.email}</a>
              <a href={profile.phoneHref}>{profile.phone}</a>
              {socials.map((s) => (
                <a key={s.name} href={s.href} target="_blank" rel="noopener noreferrer">
                  {s.name}
                </a>
              ))}
              <a href={RESUME_PATH} download>
                Download resume
              </a>
            </p>
          </div>
          <ContactForm />
        </div>
      </Scene>
    </main>
  );
}
