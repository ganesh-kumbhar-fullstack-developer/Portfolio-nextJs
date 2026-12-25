"use client";
import { Bot, SquareTerminal } from "lucide-react";
import { switchLook } from "@/lib/look";

const OPTIONS = {
  agent: { label: "go aesthetic", hint: "Switch to the aesthetic design", Icon: Bot },
  crazy: { label: "Go crazy", hint: "Switch to the crazy design", Icon: SquareTerminal },
};

/** Button that takes the visitor to the other design. `to` is the design it opens. */
export default function LookSwitch({ to, className = "" }) {
  const { label, hint, Icon } = OPTIONS[to];
  return (
    <button type="button" onClick={() => switchLook(to)} title={hint} className={`inline-flex items-center gap-2 whitespace-nowrap ${className}`}>
      <Icon className="h-4 w-4 shrink-0" aria-hidden />
      {label}
    </button>
  );
}
