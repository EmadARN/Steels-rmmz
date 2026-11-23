"use client";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", margin: 0, display: "grid", placeItems: "center", minHeight: "100vh", background: "#f7f8fa", color: "#1a2430" }}>
        <main style={{ textAlign: "center", padding: "2rem" }}>
          <p style={{ fontSize: 48, fontWeight: 800, margin: 0 }}>500</p>
          <h1 style={{ fontSize: 20, margin: "0.5rem 0" }}>Something went wrong · خطایی رخ داد · 出错了</h1>
          <button onClick={reset} style={{ marginTop: 16, padding: "0.75rem 1.5rem", fontWeight: 700, border: 0, borderRadius: 8, background: "#0f4c81", color: "#fff", cursor: "pointer" }}>Try again · تلاش دوباره · 重试</button>
        </main>
      </body>
    </html>
  );
}
