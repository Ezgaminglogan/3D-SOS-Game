/** Brand art shared by the generated app icon and share image (rendered by next/og, so flexbox-only markup). */

export const DEVELOPER = {
  name: "Logan M. Panucat",
  github: "https://github.com/Ezgaminglogan",
  githubLabel: "github.com/Ezgaminglogan",
  portfolio: "https://portfolio-665c.vercel.app/",
  portfolioLabel: "portfolio-665c.vercel.app",
};

// Same 5x5 patterns as the Blender-made 3D letters (scripts/blender/generate_models.py).
const PAT: Record<"S" | "O", string[]> = {
  S: ["#####", "#....", "#####", "....#", "#####"],
  O: ["#####", "#...#", "#...#", "#...#", "#####"],
};

export function PixelLetter({ ch, cell, color }: { ch: "S" | "O"; cell: number; color: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      {PAT[ch].map((row, r) => (
        <div key={r} style={{ display: "flex" }}>
          {row.split("").map((v, c) => (
            <div key={c} style={{ width: cell, height: cell, background: v === "#" ? color : "transparent" }} />
          ))}
        </div>
      ))}
    </div>
  );
}
