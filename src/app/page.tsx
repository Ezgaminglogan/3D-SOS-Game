"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { GameOverModal } from "@/components/ui/GameOverModal";
import { HowToPlayModal } from "@/components/ui/HowToPlayModal";
import { LetterSelector } from "@/components/ui/LetterSelector";
import { OnlineModal } from "@/components/ui/OnlineModal";
import { SavedPlayersDrawer } from "@/components/ui/SavedPlayersDrawer";
import { ScoreboardHud } from "@/components/ui/ScoreboardHud";
import { cpuName, SetupModal } from "@/components/ui/SetupModal";
import { useBrutalistTheme } from "@/hooks/useBrutalistTheme";
import { useKeyboardGridNav } from "@/hooks/useKeyboardGridNav";
import { useOnlineRoom } from "@/hooks/useOnlineRoom";
import { usePlayerStorage } from "@/hooks/usePlayerStorage";
import { useSosGame } from "@/hooks/useSosGame";
import { useSoundFx } from "@/hooks/useSoundFx";
import { THEME_COLORS } from "@/lib/boardSkins";
import { isRoomCode, type Msg } from "@/lib/online";
import { readStore, sanitizeName, writeStore } from "@/lib/storage";
import { winner } from "@/lib/sosEngine";
import type { GameConfig, Letter, PlayerIdx, SkinId } from "@/lib/types";

const GameScene = dynamic(() => import("@/components/game/GameScene"), {
  ssr: false,
  loading: () => <div className="grid h-full place-items-center font-display uppercase">Loading board…</div>,
});

const DEFAULT_CONFIG: GameConfig = { rows: 5, cols: 5, mode: "cpu", difficulty: "hard", names: ["Player 1", cpuName("hard")], first: 0 };

export default function Home() {
  const { theme, toggleTheme, skin, setSkin } = useBrutalistTheme();
  const { play, muted, toggleMute } = useSoundFx();
  const { profiles, recordGame, removeProfile } = usePlayerStorage();
  const [config, setConfig] = useState<GameConfig>(DEFAULT_CONFIG);
  const { state, place, remote, thinking, newGame, gameId } = useSosGame(config);
  const online = config.mode === "online";
  const me = config.me ?? 0;
  /** Room code from an invite link, until the guest confirms their name. */
  const [askJoin, setAskJoin] = useState<string | null>(null);
  /** Guest has received the host's board settings. */
  const [guestReady, setGuestReady] = useState(false);

  const room = useOnlineRoom((m: Msg) => {
    if (!online) return;
    if (m.t === "move") remote(m);
    else if (m.t === "hello" && me === 0) {
      const c: GameConfig = { ...config, names: [config.names[0], m.name] };
      setConfig(c);
      newGame(c);
      setOverOpen(false);
      room.send({ t: "start", rows: c.rows, cols: c.cols, first: c.first, names: c.names });
    } else if (m.t === "start" && me === 1) {
      const c: GameConfig = { ...config, rows: m.rows, cols: m.cols, first: m.first, names: m.names };
      setConfig(c);
      newGame(c);
      setOverOpen(false);
      setGuestReady(true);
    } else if (m.t === "rematch" && me === 0) hostRematch();
  });

  const [setupOpen, setSetupOpen] = useState(false);
  const [introOpen, setIntroOpen] = useState(false);
  const firstVisit = useRef(false);

  // First visit: the tutorial comes first, then setup. Returning players go straight to setup.
  useEffect(() => {
    // Invite link: ?join=CODE goes straight to joining that friend's game.
    const j = new URLSearchParams(window.location.search).get("join")?.toUpperCase();
    if (isRoomCode(j)) {
      setConfig((c) => ({ ...c, mode: "online", me: 1 }));
      setAskJoin(j);
      return;
    }
    firstVisit.current = !readStore("sos.seenIntro", (v) => (v === true ? true : null), false);
    if (firstVisit.current) setIntroOpen(true);
    else setSetupOpen(true);
  }, []);
  const closeIntro = () => {
    setIntroOpen(false);
    if (firstVisit.current) {
      firstVisit.current = false;
      writeStore("sos.seenIntro", true);
      setSetupOpen(true);
    }
  };
  const openIntro = () => { click(); setIntroOpen(true); };
  const [setupKey, setSetupKey] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [overOpen, setOverOpen] = useState(false);
  const [bonusKey, setBonusKey] = useState(0);

  const connected = room.status === "connected";
  const onlineOpen = online && (askJoin !== null || !connected || (me === 1 && !guestReady));
  const humanTurn = !state.over && (online ? connected && state.turn === me : !(config.mode === "cpu" && state.turn === 1));
  const opponentTurn = online && connected && !state.over && state.turn !== me;
  const { send } = room;
  const tryPlace = useCallback((index: number, letter: Letter) => {
    if (online && !connected) return;
    if (place(index, letter) && online) send({ t: "move", index, letter });
  }, [place, online, connected, send]);

  const nav = useKeyboardGridNav({
    rows: state.rows,
    cols: state.cols,
    enabled: !setupOpen && !drawerOpen && !overOpen && !introOpen && !onlineOpen,
    onMove: () => play("cursor-move"),
    onToggle: () => play("ui-click"),
    onPlace: (cell, letter) => tryPlace(cell.row * state.cols + cell.col, letter),
  });

  // Sound + stamp feedback for every placed letter.
  useEffect(() => {
    const m = state.lastMove;
    if (!m) return;
    play(m.letter === "S" ? "place-s" : "place-o");
    if (m.scored > 0) {
      play("score-sos", 0.12);
      if (!state.over) {
        play("bonus-turn", 0.45);
        setBonusKey((k) => k + 1);
      }
    }
  }, [state.lastMove, state.over, play]);

  // Game end: record once per game, fanfare, then show the card.
  const recorded = useRef(-1);
  useEffect(() => {
    if (!state.over || recorded.current === gameId) return;
    recorded.current = gameId;
    recordGame(config.names, state.scores, winner(state));
    play("win-fanfare", 0.5);
    const t = setTimeout(() => setOverOpen(true), 1100);
    return () => clearTimeout(t);
  }, [state, gameId, config.names, recordGame, play]);

  const click = useCallback(() => play("ui-click"), [play]);

  const startGame = (c: GameConfig) => {
    click();
    setSetupOpen(false);
    if (c.mode === "online") {
      const hc: GameConfig = { ...c, me: 0 };
      setConfig(hc);
      newGame(hc);
      room.host();
      return;
    }
    room.leave();
    setConfig({ ...c, me: undefined });
    newGame(c);
  };
  const joinGame = (code: string, name: string) => {
    const n = sanitizeName(name, "Player 2");
    setAskJoin(null);
    setSetupOpen(false);
    setGuestReady(false);
    setConfig((c) => ({ ...c, mode: "online", me: 1, names: [c.names[0], n] }));
    window.history.replaceState(null, "", "/"); // drop ?join= so the link isn't reused on refresh
    room.join(code, n);
  };
  const leaveOnline = () => {
    room.leave();
    setAskJoin(null);
    setGuestReady(false);
    window.history.replaceState(null, "", "/");
    setConfig((c) => ({ ...c, mode: "cpu", me: undefined, names: [c.names[me], cpuName(c.difficulty)] }));
    setSetupKey((k) => k + 1);
    setSetupOpen(true);
  };
  const openSetup = () => { click(); setOverOpen(false); setSetupKey((k) => k + 1); setSetupOpen(true); };
  /** Online: only the host starts games; the guest asks for one. */
  const hostRematch = () => {
    const c = { ...config, first: (1 - config.first) as PlayerIdx };
    setConfig(c);
    newGame(c);
    setOverOpen(false);
    if (online) send({ t: "start", rows: c.rows, cols: c.cols, first: c.first, names: c.names });
  };
  const rematch = () => {
    click();
    setOverOpen(false);
    if (online && me === 1) send({ t: "rematch" });
    else hostRematch();
  };
  const onSkin = (s: SkinId) => { click(); setSkin(s); };
  const colors = THEME_COLORS[theme];

  return (
    <main
      className="relative h-dvh w-full overflow-hidden"
      // After a mouse click, drop button focus so Enter/Space go back to the board (keyboard Tab users keep focus).
      onClick={(e) => { if (e.detail > 0) (e.target as HTMLElement).closest("button")?.blur(); }}
    >
      <ScoreboardHud
        names={config.names}
        scores={state.scores}
        turn={state.turn}
        over={state.over}
        rows={state.rows}
        cols={state.cols}
        thinking={thinking || opponentTurn}
        thinkingLabel={opponentTurn ? `${config.names[1 - me]}'s turn…` : undefined}
        bonusKey={bonusKey}
        skin={skin}
        onSkin={onSkin}
        theme={theme}
        onToggleTheme={() => { click(); toggleTheme(); }}
        onOpenDrawer={() => { click(); setDrawerOpen(true); }}
      />

      <div className="absolute inset-0 pt-[calc(9rem+env(safe-area-inset-top))] pb-[calc(7rem+env(safe-area-inset-bottom))] sm:pt-40 sm:pb-32 short:py-2 short:pl-[calc(14rem+env(safe-area-inset-left))] short:pr-[calc(5.5rem+env(safe-area-inset-right))]">
        <GameScene
          state={state}
          skin={skin}
          playerColors={colors.p}
          accent={colors.accent}
          focused={nav.focused}
          onHover={nav.setFocused}
          onCellClick={(i) => tryPlace(i, nav.letter)}
        />
      </div>

      <LetterSelector
        letter={nav.letter}
        onLetter={(l) => { click(); nav.setLetter(l); }}
        muted={muted}
        onToggleMute={toggleMute}
        onRestart={() => { if (online) rematch(); else { click(); newGame(config); } }}
        onSetup={openSetup}
        disabled={!humanTurn}
      />

      <SetupModal
        key={setupKey}
        open={setupOpen}
        initial={config}
        profiles={profiles}
        skin={skin}
        onSkin={setSkin}
        onStart={startGame}
        onClose={() => setSetupOpen(false)}
        onHowTo={openIntro}
        onJoin={joinGame}
        click={click}
      />
      <OnlineModal
        open={onlineOpen && !setupOpen}
        role={me === 0 ? "host" : "guest"}
        status={room.status}
        code={askJoin ?? room.code}
        error={room.error}
        askName={askJoin !== null}
        defaultName={profiles.find((p) => !p.name.startsWith("CPU"))?.name ?? "Player 2"}
        onJoin={(name) => askJoin && joinGame(askJoin, name)}
        onRejoin={() => room.code && joinGame(room.code, config.names[1])}
        onCancel={leaveOnline}
        click={click}
      />
      <SavedPlayersDrawer open={drawerOpen} profiles={profiles} onRemove={removeProfile} onHowTo={openIntro} onClose={() => setDrawerOpen(false)} />
      <HowToPlayModal open={introOpen} onClose={closeIntro} />
      <GameOverModal
        open={overOpen}
        names={config.names}
        scores={state.scores}
        winner={winner(state)}
        onRematch={rematch}
        onNewSetup={openSetup}
        onClose={() => setOverOpen(false)}
      />
    </main>
  );
}
