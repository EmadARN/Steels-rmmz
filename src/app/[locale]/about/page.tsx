import { buildCmsMetadata, CmsBody } from "@/components/shared/cms-page";
import type { Locale } from "@/i18n";
export const generateMetadata = ({ params }: { params: Promise<{ locale: string }> }) =>
  params.then((p) => buildCmsMetadata("about", p.locale));
export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return <CmsBody slug="about" locale={locale as Locale} />;
}
