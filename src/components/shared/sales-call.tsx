import { Phone } from "lucide-react";
import type { Locale } from "@/i18n";
import { salesCopy } from "@/i18n/sales";
import { office } from "@/lib/brand";
import { getSettings } from "@/lib/settings";

export async function SalesCall({ locale, compact = false }: { locale: Locale; compact?: boolean }) {
  const phone = (await getSettings())["contact.phone"]?.trim();
  return (
    <a href={`tel:${phone || office.tel}`} className="sales-call">
      <Phone size={16} aria-hidden="true" />
      {salesCopy[locale].call}
      {!compact && (
        <bdi dir="ltr" className="tnum">
          {phone || office.phone}
        </bdi>
      )}
    </a>
  );
}
