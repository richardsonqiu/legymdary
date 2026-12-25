"use client";

import { inviteText } from "@legymdary/shared";
import Link from "next/link";
import { useState } from "react";
import { Button, buttonClass, Card } from "@/components/ui";

/** Your invite link for any app, and a picture of it for an Instagram story. */
export function InviteCard({ handle }: { handle: string }) {
  const [note, setNote] = useState<string | null>(null);
  const url = () => `${location.origin}/i/${handle}`;
  async function copy() {
    try {
      await navigator.clipboard.writeText(url());
      setNote("Link copied.");
    } catch {
      setNote(url());
    }
  }
  async function send() {
    if (!navigator.share) return copy();
    try {
      await navigator.share({ text: inviteText(handle), url: url() });
    } catch (e) {
      // Closing the share sheet is not an error.
      if ((e as Error).name !== "AbortError") await copy();
    }
  }
  return (
    <Card className="space-y-3">
      <div>
        <p className="font-semibold">Bring your friends</p>
        <p className="mt-0.5 text-sm text-zinc-400">Send your link on WhatsApp, Instagram or anywhere. It opens your profile, ready to follow.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={() => void send()}>
          Invite friends
        </Button>
        <Link href="/share?kind=invite" className={buttonClass("secondary", "sm")}>
          Make a story
        </Link>
        <Button size="sm" variant="secondary" onClick={() => void copy()}>
          Copy link
        </Button>
      </div>
      <p role="status" className="break-words text-xs text-zinc-500">
        {note ?? "For a story, copy the link first and add it with Instagram's Link sticker."}
      </p>
    </Card>
  );
}
