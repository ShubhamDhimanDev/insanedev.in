import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

const D_PATH = "M30 97H56V200H30ZM67 60H100A70 70 0 0 1 100 200H67V174H100A44 44 0 0 0 100 86H67Z";

// iOS applies its own rounded mask, so this is a full-bleed square (no radius).
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#111214",
        }}
      >
        <svg width="124" height="124" viewBox="24 54 152 152" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d={D_PATH} fill="#F2F3F4" />
          <circle cx="43" cy="73" r="14" fill="#C6F432" />
        </svg>
      </div>
    ),
    { ...size },
  );
}
