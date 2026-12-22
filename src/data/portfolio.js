// Single source of truth for all portfolio content.
// Update this file when the resume changes — every section reads from here.

export const SITE_URL = "https://gktechhub.com";
export const RESUME_PATH = "/ganesh_kumbhar_fullstack_developer.pdf";

export const profile = {
  name: "Ganesh Kumbhar",
  title: "Software Engineer",
  focus: "Backend & Distributed Systems",
  stack: "Python, FastAPI, React, PostgreSQL",
  location: "Pune, Maharashtra, India",
  email: "ganeshhh2003@gmail.com",
  phone: "+91 9096378354",
  phoneHref: "tel:+919096378354",
  whatsapp: "919096378354",
  currentCompany: "Integrated Active Monitoring",
  summary:
    "Software engineer with ~2 years of experience building production systems end to end. I design event-driven pipelines, secure APIs and bulk data workflows — and I care about clean, maintainable code that keeps working under real-world load.",
};

export const socials = [
  { name: "GitHub", href: "https://github.com/ganesh-kumbhar-fullstack-developer" },
  { name: "LinkedIn", href: "https://www.linkedin.com/in/ganesh-kumbhar-fullstack-developer" },
  { name: "HackerRank", href: "https://www.hackerrank.com/profile/ganeshhh2003" },
];

export const heroStats = [
  { value: "7,000+", label: "intrusion panels on the platform I work on" },
  { value: "40+", label: "repositories consolidated into one monorepo" },
  { value: "900M+", label: "MongoDB documents aggregated efficiently" },
  { value: "5,000+", label: "users across MERN apps I shipped" },
];

export const aboutPoints = [
  {
    title: "Event-driven systems",
    text: "RabbitMQ pipelines that keep critical fire, door and ATM alerts fast even under heavy telemetry load.",
  },
  {
    title: "Secure by default",
    text: "MFA/OTP, RBAC, account lockout, VAPT remediation and audit logging built into the APIs I ship.",
  },
  {
    title: "Data at scale",
    text: "Bulk import pipelines with validation and atomic commits, and aggregations over 900M+ documents.",
  },
  {
    title: "End-to-end ownership",
    text: "From PostgreSQL schemas and FastAPI services to React admin portals and 60-page technical docs.",
  },
];

export const experience = [
  {
    company: "Integrated Active Monitoring Pvt. Ltd.",
    role: "Full Stack Software Engineer",
    period: "June 2026 – Present",
    current: true,
    location: "Pune, India",
    stack: ["Python", "FastAPI", "Django", "SQLAlchemy", "PostgreSQL", "RabbitMQ", "WebSockets", "Redis", "React", "InfluxDB", "AWS", "Docker"],
    highlights: [
      {
        title: "Monorepo consolidation",
        text: "Unified 40+ repositories into one modular monorepo for the SentrixAI intrusion platform serving 10,000+ panels, extracting shared pipeline logic and isolating panel-specific event processing using SOLID principles and design patterns.",
      },
      {
        title: "Event pipeline & real-time alerting",
        text: "Architected a distributed Panel → AWS Receiver → PostgreSQL → Forwarder pipeline with separate Event and Heartbeat RabbitMQ flows, Redis-backed cursor and heartbeat state, asynchronous processing and load-balanced consumers. Validated and classified fire, door and ATM alerts and delivered them over WebSockets to the CMS for 40+ operators.",
      },
      {
        title: "Admin portal & bulk import",
        text: "Delivered React, FastAPI and SQLAlchemy admin modules and a 9-sheet Excel bulk import/export pipeline with input validation, preview, insert/upsert and atomic transaction commits. Fixed camera de-duplication and authored a 60-page technical document covering architecture, validation rules and schema.",
      },
      {
        title: "Security & audit",
        text: "Implemented secure API design including MFA/OTP, password reset, account lockout, backend RBAC, security hardening and VAPT remediation. Added InfluxDB-based CRUD audit logging.",
      },
      {
        title: "Licensing system",
        text: "Extended the on-premise licensing service with modular object-oriented design to support multiple application types—mobile and web—per license, with independent device/metric limits, a signed .lic payload with nested app scoping, endpoint-level enforcement and a catalog-driven React license form.",
      },
      {
        title: "Health-alert reliability",
        text: "Redesigned the offline/restore alert worker with an explicit ONLINE/OFFLINE state machine, outage incident tracking with probable-cause classification, and idempotent alerts with error handling under concurrent workers, retries and out-of-order events.",
      },
      {
        title: "AI-assisted engineering & automation",
        text: "Use agentic AI coding tools including Claude Code, GitHub Copilot and OpenAI Codex for implementation, debugging, PR review and merge support. Test every change and automate documentation and releases with CI/CD.",
      },
    ],
  },
  {
    company: "SevenMentor Corporate Services",
    role: "React Developer → Full Stack Developer",
    period: "Oct 2024 – May 2026",
    current: false,
    location: "Pune, India",
    stack: ["React", "Next.js", "Redux Toolkit", "Node.js", "Express.js", "MongoDB", "Redis", "JWT", "NodeMailer"],
    highlights: [
      {
        title: "Platform delivery",
        text: "Owned 5+ production MERN applications—including CMS, LMS, Billing and Placement platforms—serving 5,000+ active users from React interfaces and Node.js/Express REST APIs through MongoDB modeling and production maintenance.",
      },
      {
        title: "Performance",
        text: "Improved application performance by 30–40% through API optimization, Redis server-side caching, server-side rendering (SSR) and optimized rendering.",
      },
      {
        title: "API design & security",
        text: "Designed modular RESTful APIs for concurrent requests with asynchronous processing, JWT authentication, RBAC and input validation.",
      },
      {
        title: "Email workflows",
        text: "Integrated NodeMailer with OAuth2 for account verification and password-reset emails.",
      },
      {
        title: "Reusable UI",
        text: "Built reusable UI components shared across modules using OOP and design patterns, cutting development time by nearly 25%.",
      },
      {
        title: "Website & CMS",
        text: "As React Developer, built the SevenMentor website in React.js and Next.js with a custom CMS and billing integration for real-time content sync. Delivered a CMS that enabled admins to publish 10+ SEO-optimized pages without developer support.",
      },
    ],
  },
];

// Engineering case studies drawn from professional work (code is proprietary).
export const caseStudies = [
  {
    title: "Real-time alert pipeline",
    tag: "Distributed systems",
    problem: "Critical fire, door and ATM alerts shared a path with high-volume panel heartbeats, so a telemetry spike could delay an emergency.",
    solution: "Split traffic into dedicated Event and Heartbeat RabbitMQ flows. Events are validated, classified and pushed over WebSockets to the monitoring CMS.",
    flow: ["Panel", "AWS Receiver", "PostgreSQL", "RabbitMQ", "Event Manager", "WebSocket → CMS"],
    impact: "Alerts reach 40+ operators across bank, retail and ATM sites without queueing behind telemetry.",
    stack: ["Python", "RabbitMQ", "PostgreSQL", "WebSockets", "AWS"],
  },
  {
    title: "Idempotent health-alert worker",
    tag: "Reliability",
    problem: "Offline/restore alerts could duplicate or flip incorrectly with concurrent workers, retries and out-of-order events.",
    solution: "Explicit ONLINE/OFFLINE state machine, outage incident tracking with probable-cause classification, and idempotent alert emission.",
    flow: ["Heartbeat", "State machine", "Incident tracker", "Alert (once)"],
    impact: "One correct alert per outage, regardless of retries or event ordering.",
    stack: ["Python", "PostgreSQL", "RabbitMQ"],
  },
  {
    title: "9-sheet Excel bulk import",
    tag: "Data engineering",
    problem: "Onboarding sites, panels and cameras by hand was slow and error-prone.",
    solution: "Import/export pipeline with dropdown validation, preview, insert/upsert and atomic commits, plus fixes for camera de-duplication and false “updated” detection.",
    flow: ["Upload", "Validate", "Preview", "Upsert", "Atomic commit"],
    impact: "Safe bulk changes in one step, documented in a 60-page technical spec.",
    stack: ["FastAPI", "SQLAlchemy", "React", "PostgreSQL"],
  },
  {
    title: "Multi-app licensing service",
    tag: "Security",
    problem: "Each on-premise license could only cover a single application type.",
    solution: "Signed .lic payload with nested app scoping, independent device/metric limits per app, endpoint-level enforcement and a catalog-driven React license form.",
    flow: ["Catalog", "Signed .lic", "App scopes", "Endpoint enforcement"],
    impact: "One license now governs web and mobile apps with separate limits.",
    stack: ["Python", "FastAPI", "React", "Cryptographic signing"],
  },
];

export const sideProjects = [
  {
    title: "Dream Homes",
    category: "Real estate platform",
    description:
      "Full-stack property platform with an admin dashboard for listings, user favourites, profile updates with image upload, secure admin auth and email/WhatsApp enquiries.",
    image: "/images/dream-homes.png",
    stack: ["React", "Node.js", "Express", "MongoDB", "Tailwind CSS"],
    liveUrl: "https://dream-homes.gktechhub.com",
    githubUrl: "https://github.com/ganesh-kumbhar-fullstack-developer/Dream-Homes",
  },
];

export const skillGroups = [
  { title: "Languages", items: ["Python", "JavaScript", "TypeScript", "SQL"] },
  {
    title: "Backend & Systems",
    items: ["FastAPI", "Django", "Node.js", "Express.js", "REST APIs", "WebSockets", "RabbitMQ", "SQLAlchemy", "Event-Driven Architecture", "Asynchronous Processing", "Redis", "Load Balancing", "Query Optimization"],
  },
  { title: "Frontend", items: ["React.js", "Next.js", "Redux Toolkit", "Tailwind CSS"] },
  { title: "Databases", items: ["PostgreSQL", "MySQL", "MongoDB", "InfluxDB", "Redis", "Indexing", "SQL/NoSQL Data Modeling"] },
  {
    title: "Cloud & Tools",
    items: ["AWS (S3, EC2)", "Docker", "Linux", "Git", "GitHub", "CI/CD", "Jest", "Postman", "Webpack"],
  },
  {
    title: "AI & Automation",
    items: ["Agentic & AI-Assisted Coding", "Claude Code", "GitHub Copilot", "OpenAI Codex", "CI/CD Automation"],
  },
  { title: "Security", items: ["JWT", "MFA / OTP", "RBAC", "Audit logging", "Input validation", "Security hardening", "VAPT remediation"] },
];

export const education = {
  degree: "B.Tech, Electronics & Telecommunication Engineering",
  institution: "Karmayogi Institute of Technology, Pandharpur",
  period: "Aug 2020 – Aug 2024",
  grade: "CGPA 8.4 / 10",
};

export const achievements = [
  "HackerRank Gold Badges in Python and JavaScript (100+ coding challenges solved).",
  "Scored 90+ in SSC, HSC and Engineering Mathematics.",
];

export const certifications = [
  { title: "React", provider: "HackerRank", href: "https://www.hackerrank.com/certificates/11f62b637b64" },
  { title: "JavaScript (Intermediate)", provider: "HackerRank", href: "https://www.hackerrank.com/certificates/81e4395e7632" },
  { title: "JavaScript (Basic)", provider: "HackerRank", href: "https://www.hackerrank.com/certificates/15eb66c0e5e6" },
  { title: "MySQL (Intermediate)", provider: "HackerRank", href: "https://www.hackerrank.com/certificates/1a96e24f8ef2" },
  { title: "MySQL (Basic)", provider: "HackerRank", href: "https://www.hackerrank.com/certificates/d536ccb7004d" },
  {
    title: "Employability & Skill Development",
    provider: "TCS iON",
    href: "https://drive.google.com/file/d/1CTGFNNZnBSAc9bpOg7dpucbns5WX-tcB/view?usp=drivesdk",
  },
];

export const navItems = [
  { id: "about", label: "About" },
  { id: "experience", label: "Experience" },
  { id: "work", label: "Work" },
  { id: "skills", label: "Skills" },
  { id: "education", label: "Education" },
  { id: "contact", label: "Contact" },
];
