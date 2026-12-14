import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

// Pre-render from the same island art and pixel lettering used on the map.
// Only the build-time project catalog determines the file paths.
export async function renderPreview(title: string, category: string, island: string) {
  const [font, artwork] = await Promise.all([
    readFile(join(process.cwd(), "src/fonts/PressStart2P-Regular.ttf")),
    readFile(join(process.cwd(), "public/worlds/archipelago", island + ".png")),
  ]);
  const size = title.length > 22 ? 52 : title.length > 14 ? 59 : 71;
  return new ImageResponse(
    <div style={{
      display: "flex", flexDirection: "column", justifyContent: "space-between",
      width: "100%", height: "100%", padding: "58px 70px",
      backgroundColor: "#0a1a4a", color: "#fff4db",
      backgroundImage: "linear-gradient(120deg, #0a1a4a 40%, #1446a0 100%)",
    }}>
      <div style={{ display: "flex", fontFamily: "Pixel", fontSize: 22, color: "#ffcf76" }}>
        {title === "Quintin Vizza" ? "PORTFOLIO" : "QUINTIN VIZZA"}
      </div>
      <div style={{ display: "flex", alignItems: "center", height: 380 }}>
        <div style={{ display: "flex", flexDirection: "column", width: 660 }}>
          <div style={{ display: "flex", fontWeight: 700, fontSize: size, lineHeight: 1.13, letterSpacing: "-2px" }}>{title}</div>
          <div style={{ display: "flex", marginTop: 22, fontSize: 32, color: "#e0f7ff" }}>{category}</div>
        </div>
        {/* ImageResponse embeds the local PNG and never fetches a remote image. */}
        <img alt="" src={`data:image/png;base64,${artwork.toString("base64")}`} width={400} height={400} />
      </div>
      <div style={{ display: "flex", paddingTop: 24, borderTop: "2px solid #7fd4f5", fontFamily: "Pixel", fontSize: 18, color: "#e0f7ff" }}>
        quintinvizza.dev
      </div>
    </div>,
    { width: 1200, height: 630, fonts: [{ name: "Pixel", data: font, weight: 400 }] },
  );
}
