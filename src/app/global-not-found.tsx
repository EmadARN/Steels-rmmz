export default function GlobalNotFound() {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", margin: 0, display: "grid", placeItems: "center", minHeight: "100vh", background: "#f7f8fa", color: "#1a2430" }}>
        <main style={{ textAlign: "center", padding: "2rem" }}>
          <p style={{ fontSize: 48, fontWeight: 800, margin: 0 }}>404</p>
          <h1 style={{ fontSize: 20, margin: "0.5rem 0" }}>Page not found · صفحه یافت نشد · 页面不存在</h1>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- global boundary renders outside the app router context */}
          <a href="/en" style={{ display: "inline-block", marginTop: 16, padding: "0.75rem 1.5rem", fontWeight: 700, borderRadius: 8, background: "#0f4c81", color: "#fff", textDecoration: "none" }}>Home · خانه · 首页</a>
        </main>
      </body>
    </html>
  );
}
