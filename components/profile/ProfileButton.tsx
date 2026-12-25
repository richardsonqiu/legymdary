import Link from "next/link";
import { Avatar } from "@/components/social/Avatar";

/** Your picture, top right on Home and Social: the one way into your profile and settings. */
export function ProfileButton({ name }: { name: string }) {
  return (
    <Link href="/profile" transitionTypes={["nav-forward"]} aria-label="Your profile and settings" className="press block shrink-0 rounded-full">
      <Avatar name={name} className="h-11 w-11" />
    </Link>
  );
}
