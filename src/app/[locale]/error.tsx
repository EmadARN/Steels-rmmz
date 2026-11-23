"use client";
export default function LocaleError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-md px-6 py-24 text-center">
      <h1 className="text-2xl font-extrabold text-text">خطایی رخ داد · Something went wrong · 出错了</h1>
      <p className="mt-3 text-sm text-muted">The page failed to load. / بارگذاری صفحه ناموفق بود. / 页面加载失败。</p>
      <button onClick={reset} className="mt-6 cursor-pointer rounded-md bg-brand px-6 py-3 font-bold text-brand-fg hover:bg-brand-hover">
        تلاش دوباره · Try again · 重试
      </button>
    </div>
  );
}
