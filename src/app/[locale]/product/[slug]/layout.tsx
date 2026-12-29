import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { getProductDetail } from "@/lib/catalog";

// Resolve publication before the segment loading boundary can stream a 200.
export default async function ProductLayout({ children, params }: LayoutProps<"/[locale]/product/[slug]">) {
  const { locale, slug } = await params;
  if (!isLocale(locale) || !(await getProductDetail(locale, slug))) notFound();
  return children;
}
