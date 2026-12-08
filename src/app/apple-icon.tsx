import { ImageResponse } from "next/og";
import { PixelLetter } from "@/lib/brand";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

// Home-screen icon: iOS rounds the corners itself, so the tile is full-bleed.
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#FACC15", position: "relative" }}>
        <PixelLetter ch="S" cell={22} color="#111111" />
        <div
          style={{
            position: "absolute",
            width: 210,
            height: 20,
            background: "#2563EB",
            border: "5px solid #111111",
            transform: "rotate(45deg)",
          }}
        />
      </div>
    ),
    size,
  );
}
