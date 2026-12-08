"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { GameOverModal } from "@/components/ui/GameOverModal";
import { HowToPlayModal } from "@/components/ui/HowToPlayModal";
import { LetterSelector } from "@/components/ui/LetterSelector";
import { SavedPlayersDrawer } from "@/components/ui/SavedPlayersDrawer";
import { ScoreboardHud } from "@/components/ui/ScoreboardHud";
import { cpuName, SetupModal } from "@/components/ui/SetupModal";
import { useBrutalistTheme } from "@/hooks/useBrutalistTheme";
import { useKeyboardGridNav } from "@/hooks/useKeyboardGridNav";
import { usePlayerStorage } from "@/hooks/usePlayerStorage";
import { useSosGame } from "@/hooks/useSosGame";
import { useSoundFx } from "@/hooks/useSoundFx";
import { THEME_COLORS } from "@/lib/boardSkins";
import { readStore, writeStore } from "@/lib/storage";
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
  const { state, place, thinking, newGame, gameId } = useSosGame(config);

  const [setupOpen, setSetupOpen] = useState(false);
  const [introOpen, setIntroOpen] = useState(false);
  const firstVisit = useRef(false);

  // First visit: the tutorial comes first, then setup. Returning players go straight to setup.
  useEffect(() => {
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

  const humanTurn = !state.over && !(config.mode === "cpu" && state.turn === 1);
  const tryPlace = useCallback((index: number, letter: Letter) => { place(index, letter); }, [place]);

  const nav = useKeyboardGridNav({
    rows: state.rows,
    cols: state.cols,
    enabled: !setupOpen && !drawerOpen && !overOpen && !introOpen,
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
    setConfig(c);
    newGame(c);
    setSetupOpen(false);
  };
  const openSetup = () => { click(); setOverOpen(false); setSetupKey((k) => k + 1); setSetupOpen(true); };
  const rematch = () => {
    click();
    const c = { ...config, first: (1 - config.first) as PlayerIdx };
    setConfig(c);
    newGame(c);
    setOverOpen(false);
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
        thinking={thinking}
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
        onRestart={() => { click(); newGame(config); }}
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
