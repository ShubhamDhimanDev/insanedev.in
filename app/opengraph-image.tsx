import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const alt = "insanedev: freelance SaaS and full-stack developer";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Fonts are read once at module scope (they do not depend on the request).
const fontDir = join(process.cwd(), "assets", "fonts");
const [sora600, sora800] = await Promise.all([
  readFile(join(fontDir, "Sora-SemiBold.ttf")),
  readFile(join(fontDir, "Sora-ExtraBold.ttf")),
]);

const BG = "#111214";
const TEXT = "#F2F3F4";
const LIME = "#C6F432";

// iD mark: the i stem is the D's left wall, its dot is the D's top-left corner.
// Same geometry as design/logos and the "OG / B Brand card" frame in Figma.
const D_PATH = "M30 97H56V200H30ZM67 60H100A70 70 0 0 1 100 200H67V174H100A44 44 0 0 0 100 86H67Z";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: BG,
          color: TEXT,
          fontFamily: "Sora",
        }}
      >
        <svg width="220" height="220" viewBox="24 54 152 152" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d={D_PATH} fill={TEXT} />
          <circle cx="43" cy="73" r="14" fill={LIME} />
        </svg>

        <div style={{ display: "flex", marginTop: 28, fontSize: 96, fontWeight: 800, letterSpacing: -3.8 }}>
          insanedev<span style={{ color: LIME }}>.</span>
        </div>

        <div
          style={{
            display: "flex",
            marginTop: 28,
            padding: "14px 28px",
            border: `2px solid ${LIME}`,
            borderRadius: 999,
            color: LIME,
            fontSize: 26,
            fontWeight: 600,
          }}
        >
          Freelance SaaS & full-stack developer
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Sora", data: sora600, weight: 600, style: "normal" },
        { name: "Sora", data: sora800, weight: 800, style: "normal" },
      ],
    },
  );
}
