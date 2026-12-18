import { ImageResponse } from "next/og";

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

// iD mark on the graphite tile (same geometry as design/logos/01-solid-dark.svg).
const D_PATH = "M30 97H56V200H30ZM67 60H100A70 70 0 0 1 100 200H67V174H100A44 44 0 0 0 100 86H67Z";

export default function Icon() {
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
          borderRadius: 120,
        }}
      >
        <svg width="360" height="360" viewBox="24 54 152 152" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d={D_PATH} fill="#F2F3F4" />
          <circle cx="43" cy="73" r="14" fill="#C6F432" />
        </svg>
      </div>
    ),
    { ...size },
  );
}
