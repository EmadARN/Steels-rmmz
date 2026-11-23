import Link from "next/link";
export default function LocaleNotFound() {
  return (
    <div className="mx-auto max-w-md px-6 py-24 text-center">
      <p className="tnum text-6xl font-black text-brand">404</p>
      <h1 className="mt-4 text-xl font-extrabold text-text">صفحه یافت نشد · Page not found · 页面不存在</h1>
      <p className="mt-2 text-sm text-muted">The page does not exist or was moved. / این صفحه وجود ندارد یا جابه‌جا شده است. / 页面不存在或已移动。</p>
      <Link href="/en" className="mt-6 inline-block cursor-pointer rounded-md bg-brand px-6 py-3 font-bold text-brand-fg hover:bg-brand-hover">بازگشت به خانه · Home · 首页</Link>
    </div>
  );
}
