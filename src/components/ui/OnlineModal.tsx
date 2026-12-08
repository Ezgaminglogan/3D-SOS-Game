"use client";
import { useState } from "react";
import type { RoomStatus } from "@/hooks/useOnlineRoom";
import { BrutalDialog } from "./BrutalDialog";

interface Props {
  open: boolean;
  role: "host" | "guest";
  status: RoomStatus;
  code: string | null;
  error: string | null;
  /** Guest arriving from an invite link: ask for a name before connecting. */
  askName: boolean;
  defaultName: string;
  onJoin: (name: string) => void;
  /** Guest lost the connection: try the same room again. */
  onRejoin: () => void;
  /** Leave the online game and go back to setup. */
  onCancel: () => void;
  click: () => void;
}

const btn = "brutal press py-3 font-display uppercase";

export function OnlineModal({ open, role, status, code, error, askName, defaultName, onJoin, onRejoin, onCancel, click }: Props) {
  const [name, setName] = useState(defaultName);
  const [copied, setCopied] = useState(false);
  const link = code && typeof window !== "undefined" ? `${window.location.origin}/?join=${code}` : "";
  const canShare = typeof navigator !== "undefined" && "share" in navigator;

  const copy = async () => {
    click();
    try { await navigator.clipboard.writeText(link); setCopied(true); } catch { /* user can still select the text */ }
  };
  const share = async () => {
    click();
    try { await navigator.share({ title: "3D-SOS Game", text: "Play SOS with me!", url: link }); } catch { /* dismissed */ }
  };

  let title = "Connecting…";
  let body: React.ReactNode = <p>Connecting to your friend…</p>;
  if (status === "error") {
    title = "Can't connect";
    body = <p role="alert">{error}</p>;
  } else if (askName) {
    title = "Join a friend's game";
    body = (
      <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); onJoin(name); }}>
        <p>Your friend invited you to play SOS. Room code <b className="font-mono">{code}</b>.</p>
        <label htmlFor="guest-name" className="text-xs font-bold uppercase text-p2">Your name</label>
        <input id="guest-name" className="brutal px-3 py-2 font-bold uppercase" maxLength={16} autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} />
        <button type="submit" autoFocus className={`${btn} !bg-p2 !text-on-p`}>Join game</button>
      </form>
    );
  } else if (role === "host" && (status === "waiting" || status === "left")) {
    title = status === "left" ? "Your friend left" : "Invite a friend";
    body = (
      <div className="flex flex-col gap-3">
        <p>{status === "left" ? "They can come back with the same link. A new game starts when they do." : "Send this link to your friend. The game starts as soon as they open it."}</p>
        <input readOnly aria-label="Invite link" className="brutal w-full px-3 py-2 font-mono text-sm" value={link} onFocus={(e) => e.target.select()} />
        <p className="text-sm">Or tell them the code <b className="font-mono text-lg tracking-widest">{code}</b></p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <button type="button" autoFocus onClick={copy} className={`${btn} flex-1 !bg-accent !text-on-accent`}>{copied ? "Copied!" : "Copy link"}</button>
          {canShare && <button type="button" onClick={share} className={`${btn} flex-1`}>Share…</button>}
        </div>
        <p className="animate-pulse text-xs font-bold uppercase">Waiting for your friend…</p>
      </div>
    );
  } else if (role === "guest" && status === "left") {
    title = "Connection lost";
    body = (
      <div className="flex flex-col gap-3">
        <p>You lost the connection to your friend&apos;s game. If they still have it open, you can jump back in. A new round starts when you do.</p>
        <button type="button" autoFocus onClick={() => { click(); onRejoin(); }} className={`${btn} !bg-p2 !text-on-p`}>Rejoin</button>
      </div>
    );
  }

  return (
    // closedBy none: this dialog only closes through its buttons or when the game connects.
    <BrutalDialog open={open} onClose={() => {}} closedBy="none" title={title}>
      <div className="flex flex-col gap-4">
        {body}
        <button type="button" onClick={() => { click(); onCancel(); }} className="self-center text-sm font-bold underline underline-offset-4 press">
          {status === "error" || status === "left" ? "Back to setup" : "Cancel"}
        </button>
      </div>
    </BrutalDialog>
  );
}
