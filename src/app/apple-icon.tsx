import { ImageResponse } from "next/og";

export const runtime = "edge";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: 180,
          height: 180,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(145deg, #b878b8 0%, #8f4e8f 100%)",
          borderRadius: 36,
        }}
      >
        {/* Outer glow ring */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 120,
            height: 120,
            borderRadius: "50%",
            background: "rgba(255,255,255,0.12)",
          }}
        >
          {/* Inner sparkle circle */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 84,
              height: 84,
              borderRadius: "50%",
              background: "rgba(255,255,255,0.18)",
            }}
          >
            {/* Star / sparkle shape made from rotated bars */}
            <div style={{ display: "flex", position: "relative", width: 44, height: 44 }}>
              {/* Vertical bar */}
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  left: "50%",
                  transform: "translateX(-50%)",
                  width: 8,
                  height: 44,
                  borderRadius: 4,
                  background: "white",
                }}
              />
              {/* Horizontal bar */}
              <div
                style={{
                  position: "absolute",
                  top: "50%",
                  left: 0,
                  transform: "translateY(-50%)",
                  width: 44,
                  height: 8,
                  borderRadius: 4,
                  background: "white",
                }}
              />
              {/* Diagonal \ */}
              <div
                style={{
                  position: "absolute",
                  top: "50%",
                  left: "50%",
                  transform: "translate(-50%, -50%) rotate(45deg)",
                  width: 6,
                  height: 36,
                  borderRadius: 3,
                  background: "rgba(255,255,255,0.65)",
                }}
              />
              {/* Diagonal / */}
              <div
                style={{
                  position: "absolute",
                  top: "50%",
                  left: "50%",
                  transform: "translate(-50%, -50%) rotate(-45deg)",
                  width: 6,
                  height: 36,
                  borderRadius: 3,
                  background: "rgba(255,255,255,0.65)",
                }}
              />
            </div>
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
