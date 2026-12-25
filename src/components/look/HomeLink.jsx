"use client";
import Link from "next/link";
import { LOOK_PATHS, useLook } from "@/lib/look";

/** Link to the home page of whichever design the visitor is using. */
export default function HomeLink({ hash = "", ...props }) {
  return <Link href={`${LOOK_PATHS[useLook()]}${hash}`} {...props} />;
}
