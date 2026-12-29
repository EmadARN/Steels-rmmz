import type { Locale } from "./config";
import type { ProductFamily } from "@/lib/product-families";

export const experience = {
  fa: {
    materials: "مرور مقاطع استیل",
    families: {
      sheet: { name: "شیت", detail: "گرید، ضخامت و ابعاد برش" },
      coil: { name: "کویل", detail: "عرض رول، ضخامت و پرداخت سطح" },
      bar: { name: "میلگرد", detail: "گرید، قطر و طول" },
      weldedPipe: { name: "لولهٔ درزدار", detail: "نوع جوش، قطر خارجی و ضخامت جداره" },
      seamlessPipe: { name: "لولهٔ بدون درز", detail: "قطر خارجی، ضخامت جداره و رده" },
    },
    aboutIntro:
      "تیم فروش فولاد اینگهای در انتخاب ورق، کویل، میلگرد و لوله استنلس استیل با واحدهای خرید و تولید همکاری می‌کند. پیش از ارائه قیمت، گرید، ابعاد و شرایط تحویل پروژه را بررسی می‌کنیم.",
    aboutBodyTitle: "از مشخصات فنی تا استعلام خرید",
    aboutBody:
      "شیت، کویل، میلگرد و لوله‌های درزدار و بدون درز در خانواده‌های جداگانه ارائه می‌شوند. در صفحهٔ هر محصول می‌توانید مشخصات ثبت‌شده را بررسی کنید و مقدار موردنیاز را در سبد استعلام قرار دهید. اگر نقشه یا استاندارد خاصی دارید، آن را در توضیحات درخواست ذکر کنید تا فروش اقلام را با همان الزامات بررسی کند.",
    aboutTopics: ["مرور خانواده‌های محصول", "بررسی گرید و ابعاد", "استعلام بر اساس نیاز پروژه"],
    office: "مشخصات دفتر Yinghai",
    phone: "تلفن دفتر",
    email: "ایمیل",
    address: "نشانی",
    addressValue: "تهران، نیاوران، خیابان باهنر، ساختمان فارومید، پلاک ۵۴",
  },
  en: {
    materials: "Explore stainless steel forms",
    families: {
      sheet: { name: "Sheet", detail: "Grade, thickness and cut dimensions" },
      coil: { name: "Coil", detail: "Coil width, thickness and finish" },
      bar: { name: "Round bar", detail: "Grade, diameter and length" },
      weldedPipe: { name: "Welded pipe", detail: "Weld type, outside diameter and wall thickness" },
      seamlessPipe: { name: "Seamless pipe", detail: "Outside diameter, wall thickness and schedule" },
    },
    aboutIntro:
      "Our steel sales team helps procurement and fabrication teams specify stainless steel sheet, coil, bar and pipe. We review grades, dimensions and delivery needs before quoting.",
    aboutBodyTitle: "From specifications to a quotation",
    aboutBody:
      "Sheet, coil, round bar, welded pipe and seamless pipe are listed separately. Review each product's listed specifications and add the quantities you need to a quotation request. If your project follows a drawing or a particular standard, include it in the request notes so sales can review each item against those requirements.",
    aboutTopics: ["Browse product families", "Check grades and dimensions", "Request a project quotation"],
    office: "Yinghai office details",
    phone: "Office phone",
    email: "Email",
    address: "Address",
    addressValue: "No. 54, Faromid Building, Bahonar Street, Niavaran, Tehran",
  },
  "zh-CN": {
    materials: "浏览不锈钢产品形状",
    families: {
      sheet: { name: "板材", detail: "牌号、厚度和切割尺寸" },
      coil: { name: "卷材", detail: "卷宽、厚度和表面处理" },
      bar: { name: "圆棒", detail: "牌号、直径和长度" },
      weldedPipe: { name: "焊接管", detail: "焊接方式、外径和壁厚" },
      seamlessPipe: { name: "无缝管", detail: "外径、壁厚和壁厚等级" },
    },
    aboutIntro:
      "盈海钢材销售团队协助采购和加工企业选购不锈钢板材、卷材、圆棒和管材。报价前，我们会核对牌号、尺寸及交付要求。",
    aboutBodyTitle: "从技术规格到采购报价",
    aboutBody:
      "板材、卷材、圆棒、焊接管和无缝管分别列出。查看每项产品的技术规格，将所需数量加入询价单。如项目有图纸或特定标准，请在询价备注中注明，便于销售团队据此审核。",
    aboutTopics: ["浏览产品系列", "核对牌号和尺寸", "按项目需求询价"],
    office: "Yinghai 办公室信息",
    phone: "办公电话",
    email: "电子邮箱",
    address: "地址",
    addressValue: "德黑兰，尼亚瓦兰区，巴霍纳尔街，法罗米德大楼，54号",
  },
} satisfies Record<
  Locale,
  {
    materials: string;
    families: Record<ProductFamily, { name: string; detail: string }>;
    aboutIntro: string;
    aboutBodyTitle: string;
    aboutBody: string;
    aboutTopics: string[];
    office: string;
    phone: string;
    email: string;
    address: string;
    addressValue: string;
  }
>;
