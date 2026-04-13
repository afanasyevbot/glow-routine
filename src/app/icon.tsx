import { ImageResponse } from "next/og";

export const runtime = "edge";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: 32,
          height: 32,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(145deg, #b878b8 0%, #8f4e8f 100%)",
          borderRadius: 7,
        }}
      >
        <div style={{ display: "flex", position: "relative", width: 16, height: 16 }}>
          <div
            style={{
              position: "absolute",
              top: 0,
              left: "50%",
              transform: "translateX(-50%)",
              width: 3,
              height: 16,
              borderRadius: 2,
              background: "white",
            }}
          />
          <div
            style={{
              position: "absolute",
              top: "50%",
              left: 0,
              transform: "translateY(-50%)",
              width: 16,
              height: 3,
              borderRadius: 2,
              background: "white",
            }}
          />
          <div
            style={{
              position: "absolute",
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%) rotate(45deg)",
              width: 2,
              height: 13,
              borderRadius: 1,
              background: "rgba(255,255,255,0.65)",
            }}
          />
          <div
            style={{
              position: "absolute",
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%) rotate(-45deg)",
              width: 2,
              height: 13,
              borderRadius: 1,
              background: "rgba(255,255,255,0.65)",
            }}
          />
        </div>
      </div>
    ),
    { ...size }
  );
}
