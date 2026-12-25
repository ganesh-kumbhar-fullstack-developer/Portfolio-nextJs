import Home from "@/components/home/Home.jsx";
import About from "@/components/about/About.jsx";
import ExperienceSection from "@/components/experience/ExperienceSection.jsx";
import Projects from "@/components/projects/Projects.jsx";
import Skills from "@/components/skills/Skills.jsx";
import EducationSection from "@/components/education/EducationSection.jsx";
import Contact from "@/components/contact/Contact.jsx";
import ContactButtons from "@/components/contactButtons/ContactButtons.jsx";
import { SITE_URL } from "@/data/portfolio";

export const metadata = {
  title: "Crazy mode",
  // Same content as the main page in another design, so search engines should index that one
  alternates: { canonical: SITE_URL },
};

export default function Page() {
  return (
    <main id="main">
      <Home />
      <About />
      <ExperienceSection />
      <Projects />
      <Skills />
      <EducationSection />
      <Contact />
      <ContactButtons />
    </main>
  );
}
