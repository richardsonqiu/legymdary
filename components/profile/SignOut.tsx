"use client";

import { signOut } from "next-auth/react";
import { LogoutIcon } from "@/components/icons";
import { Button } from "@/components/ui";

export function SignOut() {
  return (
    <Button variant="secondary" size="lg" className="w-full" onClick={() => void signOut({ callbackUrl: "/" })}>
      <LogoutIcon className="h-5 w-5" /> Sign out
    </Button>
  );
}
