"use client";
import Image from "next/image";
import { BookOpen, Download, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, X } from "lucide-react";
import { useRef, useState } from "react";
import type { Locale } from "@/i18n";
import "./brochure.css";

const pdf = "/Yinghai-Final-CMYK-LTR-Revised.pdf";
const labels = {
  fa: {
    title: "کاتالوگ محصولات استنلس استیل",
    meta: "۱۲ صفحه · فارسی و انگلیسی",
    view: "مشاهده آنلاین",
    download: "دانلود PDF",
    close: "بستن",
    prev: "صفحه قبل",
    next: "صفحه بعد",
    zoom: "بزرگ‌نمایی",
    fit: "نمایش کامل",
    page: "صفحه",
    spec: "مشخصات",
    sections: ["جلد", "کویل", "ورق و پلیت", "لوله درزدار", "لوله بدون درز", "میلگرد", "تماس با فروش"],
  },
  en: {
    title: "Stainless steel product catalog",
    meta: "12 pages · Persian and English",
    view: "View online",
    download: "Download PDF",
    close: "Close",
    prev: "Previous page",
    next: "Next page",
    zoom: "Zoom in",
    fit: "Fit page",
    page: "Page",
    spec: "Specifications",
    sections: [
      "Cover",
      "Coil",
      "Sheet & plate",
      "Welded pipe",
      "Seamless pipe",
      "Round bar",
      "Sales contacts",
    ],
  },
  "zh-CN": {
    title: "不锈钢产品目录",
    meta: "12 页 · 波斯语和英语",
    view: "在线查看",
    download: "下载 PDF",
    close: "关闭",
    prev: "上一页",
    next: "下一页",
    zoom: "放大",
    fit: "适应页面",
    page: "页码",
    spec: "规格",
    sections: ["封面", "钢卷", "薄板和厚板", "焊管", "无缝管", "圆钢", "联系销售"],
  },
};
export function Brochure({ locale, compact = false }: { locale: Locale; compact?: boolean }) {
  const t = labels[locale];
  const dialog = useRef<HTMLDialogElement>(null);
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(false);
  const [opened, setOpened] = useState(false);
  const pages = Array.from(
    { length: 12 },
    (_, i) => t.sections[Math.floor((i + 1) / 2)] + (i > 0 && i % 2 === 0 ? " · " + t.spec : ""),
  );
  function go(n: number) {
    if (n < 1 || n > pages.length) return;
    setZoom(false);
    setPage(n);
  }
  function open() {
    setOpened(true);
    dialog.current?.showModal();
  }
  const download = (
    <a href={pdf} download="Yinghai-Stainless-Steel.pdf">
      <Download size={17} aria-hidden />
      {t.download}
    </a>
  );
  return (
    <>
      <div className={compact ? "brochure brochure-small" : "brochure"}>
        {!compact && (
          <button
            type="button"
            className="brochure-cover"
            onClick={open}
            aria-label={t.view + " · " + t.title}
          >
            <Image src="/brochure/cover.webp" alt="" width={180} height={255} unoptimized />
          </button>
        )}
        <div>
          <strong>{t.title}</strong>
          <div className="brochure-meta">
            {t.meta} · <bdi dir="ltr">36.6 MB</bdi>
          </div>
        </div>
        <div className="brochure-links">
          <button type="button" onClick={open} aria-haspopup="dialog">
            <BookOpen size={18} aria-hidden />
            {t.view}
          </button>
          {download}
        </div>
      </div>
      <dialog
        className="brochure-reader"
        ref={dialog}
        aria-label={t.title}
        onClose={() => setOpened(false)}
        onKeyDown={(e) => {
          if (e.target instanceof HTMLSelectElement) return;
          if (e.key === "ArrowLeft") go(page - 1);
          if (e.key === "ArrowRight") go(page + 1);
        }}
      >
        <div className="brochure-bar">
          <strong>{t.title}</strong>
          {download}
          <button type="button" autoFocus onClick={() => dialog.current?.close()} aria-label={t.close}>
            <X />
          </button>
        </div>
        <div className="brochure-sheet" key={page + "-" + zoom} dir="ltr" data-scroll-native>
          {opened && (
            <Image
              unoptimized
              loading="eager"
              src={"/brochure/" + page + ".webp"}
              width={1501}
              height={2122}
              className={zoom ? "enlarged" : ""}
              alt={pages[page - 1]}
            />
          )}
        </div>
        <div className="brochure-bar" dir="ltr">
          <button type="button" disabled={page === 1} onClick={() => go(page - 1)} aria-label={t.prev}>
            <ChevronLeft />
          </button>
          <select
            dir={locale === "fa" ? "rtl" : "ltr"}
            aria-label={t.page}
            value={page}
            onChange={(e) => go(Number(e.target.value))}
          >
            {pages.map((name, i) => (
              <option value={i + 1} key={i}>
                {i + 1} / 12 · {name}
              </option>
            ))}
          </select>
          <button type="button" disabled={page === 12} onClick={() => go(page + 1)} aria-label={t.next}>
            <ChevronRight />
          </button>
          <button type="button" onClick={() => setZoom(!zoom)} aria-label={zoom ? t.fit : t.zoom}>
            {zoom ? <ZoomOut /> : <ZoomIn />}
          </button>
        </div>
      </dialog>
    </>
  );
}
