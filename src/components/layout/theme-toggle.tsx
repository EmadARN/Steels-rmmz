"use client";
import { useEffect } from "react";

export function ThemeToggle({ label }: { label: string }) {
  useEffect(() => {
    const workspace = document.getElementById("admin-workspace");
    if (!workspace) return;
    const preference = localStorage.getItem("ib2b_theme");
    workspace.dataset.theme =
      preference ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  }, []);
  return (
    <button
      type="button"
      onClick={() => {
        const workspace = document.getElementById("admin-workspace");
        if (!workspace) return;
        const theme = workspace.dataset.theme === "dark" ? "light" : "dark";
        workspace.dataset.theme = theme;
        localStorage.setItem("ib2b_theme", theme);
      }}
      aria-label={label}
      title={label}
      className="store-icon"
    >
      <svg
        width="17"
        height="17"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        aria-hidden="true"
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
      </svg>
    </button>
  );
}
