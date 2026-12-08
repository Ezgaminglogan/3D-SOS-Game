"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { DataConnection, Peer } from "peerjs";
import { makeRoomCode, parseMessage, peerIdFor, RateLimiter, type Msg } from "@/lib/online";

export type RoomStatus = "idle" | "connecting" | "waiting" | "connected" | "left" | "error";

/** Largest message we ever send is ~150 bytes; anything far bigger is junk or abuse. */
const MAX_MSG_BYTES = 1024;
const PING_MS = 4000;
/** Long enough to survive a quick switch to a chat app on a phone. */
const SILENCE_MS = 30000;

/**
 * Two-player room over WebRTC (PeerJS). The public PeerJS broker only introduces the two browsers;
 * moves then go browser to browser. Host is player 1, guest is player 2.
 */
export function useOnlineRoom(onMessage: (m: Msg) => void) {
  const [status, setStatus] = useState<RoomStatus>("idle");
  const [code, setCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const peerRef = useRef<Peer | null>(null);
  const connRef = useRef<DataConnection | null>(null);
  const handler = useRef(onMessage);
  handler.current = onMessage;

  const leave = useCallback(() => {
    peerRef.current?.destroy();
    peerRef.current = null;
    connRef.current = null;
    setStatus("idle");
    setCode(null);
    setError(null);
  }, []);

  useEffect(() => {
    // Close on purpose when the tab goes away so the friend finds out right away.
    const bye = () => peerRef.current?.destroy();
    window.addEventListener("pagehide", bye);
    return () => { window.removeEventListener("pagehide", bye); bye(); };
  }, []);

  const fail = (msg: string) => { setError(msg); setStatus("error"); };

  const attach = (conn: DataConnection, onOpen?: () => void) => {
    const limiter = new RateLimiter(20, 10);
    let lastHeard = Date.now();
    let beat: ReturnType<typeof setInterval> | undefined;
    conn.on("open", () => {
      setStatus("connected");
      onOpen?.();
      beat = setInterval(() => {
        if (Date.now() - lastHeard > SILENCE_MS) { conn.close(); gone(); return; }
        conn.send({ t: "ping" } satisfies Msg);
      }, PING_MS);
    });
    conn.on("data", (raw) => {
      if (connRef.current !== conn) return;
      lastHeard = Date.now();
      if (!limiter.allow()) { conn.close(); return; } // flooding: drop the peer
      let bytes = Infinity;
      try { bytes = JSON.stringify(raw).length; } catch { /* unserializable: dropped below */ }
      if (bytes > MAX_MSG_BYTES) return;
      const m = parseMessage(raw);
      if (m && m.t !== "ping") handler.current(m);
    });
    const gone = () => {
      clearInterval(beat);
      if (connRef.current === conn) { connRef.current = null; setStatus("left"); }
    };
    conn.on("close", gone);
    conn.on("error", gone);
  };

  const host = useCallback(async () => {
    leave();
    setStatus("connecting");
    const { Peer } = await import("peerjs");
    const open = (tries: number) => {
      const c = makeRoomCode();
      const peer = new Peer(peerIdFor(c));
      peerRef.current = peer;
      peer.on("open", () => { setCode(c); setStatus("waiting"); });
      peer.on("connection", (conn) => {
        if (connRef.current?.open) { conn.on("open", () => conn.close()); return; } // room is full
        connRef.current = conn;
        attach(conn);
      });
      peer.on("error", (e) => {
        if (peerRef.current !== peer) return;
        if (e.type === "unavailable-id" && tries < 3) { peer.destroy(); open(tries + 1); return; }
        if (e.type === "peer-unavailable") return;
        fail("Couldn't reach the online server. Check your connection and try again.");
      });
    };
    open(0);
  }, [leave]);

  const join = useCallback(async (roomCode: string, name: string) => {
    leave();
    setStatus("connecting");
    setCode(roomCode);
    const { Peer } = await import("peerjs");
    const peer = new Peer();
    peerRef.current = peer;
    peer.on("open", () => {
      const conn = peer.connect(peerIdFor(roomCode), { serialization: "json", reliable: true });
      connRef.current = conn;
      attach(conn, () => conn.send({ t: "hello", name } satisfies Msg));
    });
    peer.on("error", (e) => {
      if (peerRef.current !== peer) return;
      fail(e.type === "peer-unavailable"
        ? "That game isn't open anymore. Ask your friend for a new link."
        : "Couldn't reach the online server. Check your connection and try again.");
    });
  }, [leave]);

  const send = useCallback((m: Msg) => {
    if (connRef.current?.open) connRef.current.send(m);
  }, []);

  return { status, code, error, host, join, send, leave };
}
