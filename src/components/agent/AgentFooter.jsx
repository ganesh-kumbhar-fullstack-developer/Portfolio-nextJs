import Link from "next/link";
import OpenTerminalButton from "@/components/terminal/OpenTerminalButton.jsx";
import LookSwitch from "@/components/look/LookSwitch.jsx";
import { profile } from "@/data/portfolio";

export default function AgentFooter() {
  return (
    <footer className="pv-end">
      <p>
        © {new Date().getFullYear()} {profile.name}, Pune
      </p>
      <OpenTerminalButton>Open the terminal</OpenTerminalButton>
      <LookSwitch to="crazy" />
      <Link href="/privacy-policy">Privacy</Link>
      <Link href="/terms-of-service">Terms</Link>
    </footer>
  );
}
