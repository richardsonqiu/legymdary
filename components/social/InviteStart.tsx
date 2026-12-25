"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";
import { keepInvite } from "@/lib/invite";

/** Remembers who invited you, then goes to sign-in. */
export function InviteStart({ handle }: { handle: string }) {
  const router = useRouter();
  return (
    <Button
      size="lg"
      className="w-full"
      onClick={() => {
        keepInvite(handle);
        router.push("/login");
      }}
    >
      Join @{handle}
    </Button>
  );
}
