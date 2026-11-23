import Link from "next/link";
export default function GlobalNotFound() {
  return (
    <html lang="en" dir="ltr">
      <body style={{ fontFamily: "system-ui, sans-serif", margin: 0, background: "#0c1117", color: "#e6eaf0", minHeight: "100vh", display: "grid", placeItems: "center" }}>
        <main style={{ textAlign: "center", padding: "2rem" }}>
          <h1 style={{ fontSize: "1.5rem", marginBottom: "0.5rem" }}>404 — Page not found / صفحه یافت نشد / 页面不存在</h1>
          <p style={{ color: "#9aa7b4", marginBottom: "1.5rem" }}>The page does not exist or was moved.</p>
          <Link href="/en" style={{ color: "#7dd3fc" }}>Go to homepage</Link>
        </main>
      </body>
    </html>
  );
}
