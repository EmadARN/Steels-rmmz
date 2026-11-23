// Pass-through root layout — real <html> lives in app/[locale]/layout.tsx (per-locale lang/dir).
// Unmatched top-level paths render app/global-not-found.tsx. See ADR-019.
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
