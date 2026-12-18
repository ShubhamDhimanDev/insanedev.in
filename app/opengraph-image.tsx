import { ImageResponse } from "next/og";

export const alt = "Shubham Dhiman: freelance SaaS and full-stack developer";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#111214",
          color: "#F2F3F4",
          padding: 72,
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", fontSize: 40, fontWeight: 800 }}>
          insanedev<span style={{ color: "#C6F432" }}>.</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 112, fontWeight: 800, lineHeight: 1 }}>
          <span>SaaS products,</span>
          <span style={{ display: "flex" }}>
            built and&nbsp;<span style={{ color: "#C6F432" }}>shipped.</span>
          </span>
        </div>
        <div style={{ display: "flex", fontSize: 32, color: "#9DA1A8" }}>
          Shubham Dhiman · Freelance full-stack developer
        </div>
      </div>
    ),
    { ...size },
  );
}
