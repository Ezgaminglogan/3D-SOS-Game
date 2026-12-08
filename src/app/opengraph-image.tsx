import { ImageResponse } from "next/og";
import { DEVELOPER, PixelLetter } from "@/lib/brand";

export const alt = `3D-SOS Game: the classic Philippine grid game in neo-brutalist 3D, made by ${DEVELOPER.name}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const INK = "#111111";
const box = { border: `6px solid ${INK}`, boxShadow: `10px 10px 0 ${INK}`, display: "flex" } as const;

/** Link-preview card: block-letter SOS, a played board, and the developer credit. */
export default function OpengraphImage() {
  const tile = (letter: "S" | "O" | null, color: string, k: number) => (
    <div key={k} style={{ width: 96, height: 96, background: "#FFFFFF", border: `5px solid ${INK}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
      {letter && <PixelLetter ch={letter} cell={12} color={color} />}
    </div>
  );
  const board: ("S" | "O" | null)[] = ["S", null, null, null, "O", null, null, null, "S"];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          padding: 64,
          gap: 64,
          background: "#F4F1EA",
          backgroundImage: "linear-gradient(rgba(17,17,17,0.08) 2px, transparent 2px), linear-gradient(90deg, rgba(17,17,17,0.08) 2px, transparent 2px)",
          backgroundSize: "40px 40px",
          color: INK,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
            <div style={{ display: "flex", gap: 22, alignItems: "flex-end" }}>
              <PixelLetter ch="S" cell={26} color="#2563EB" />
              <PixelLetter ch="O" cell={26} color="#EF4444" />
              <PixelLetter ch="S" cell={26} color="#2563EB" />
              <div style={{ ...box, background: "#FACC15", padding: "6px 16px", fontSize: 40, marginLeft: 8 }}>3D</div>
            </div>
            <div style={{ fontSize: 40, lineHeight: 1.25, maxWidth: 560 }}>
              The classic Philippine grid game, rebuilt in chunky 3D. Play a friend or the CPU.
            </div>
          </div>

          <div style={{ ...box, background: "#FFFFFF", flexDirection: "column", padding: "18px 24px", gap: 6, alignSelf: "flex-start" }}>
            <div style={{ fontSize: 34 }}>{`Made by ${DEVELOPER.name}`}</div>
            <div style={{ fontSize: 24, color: "#2563EB" }}>{DEVELOPER.githubLabel}</div>
            <div style={{ fontSize: 24, color: "#2563EB" }}>{DEVELOPER.portfolioLabel}</div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center" }}>
          <div style={{ ...box, background: "#FACC15", padding: 14, position: "relative" }}>
            <div style={{ display: "flex", flexWrap: "wrap", width: 3 * 96 + 2 * 10, gap: 10 }}>
              {board.map((l, i) => tile(l, l === "O" ? "#EF4444" : "#2563EB", i))}
            </div>
            <div style={{ position: "absolute", left: 30, top: 150, width: 300, height: 22, background: "#2563EB", border: `5px solid ${INK}`, transform: "rotate(45deg)" }} />
          </div>
        </div>
      </div>
    ),
    size,
  );
}
