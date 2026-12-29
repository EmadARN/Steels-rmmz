import type { Locale } from "./config";

type Editorial = {
  heroAccent: string;
  heroBody: string;
  familiesIntro: string;
  featuredIntro: string;
  fieldGuide: string;
  guideIntro: string;
  guide: { title: string; body: string }[];
  orderIntro: string;
  contactHeading: string;
  contactIntro: string;
  contactBrief: string;
  contactBriefIntro: string;
  contactBriefItems: string[];
  contactFormIntro: string;
  messagePlaceholder: string;
  contactMethods: string;
  contactLabels: [string, string, string];
  openProducts: string;
  arrowToSection: string;
};

const editorial: Record<Locale, Editorial> = {
  fa: {
    heroAccent: "برای ساخت و تولید",
    heroBody:
      "شیت، کویل، میلگرد و لولهٔ درزدار یا بدون درز را بر اساس مشخصات فنی انتخاب کنید و برای پروژه استعلام بگیرید.",
    familiesIntro:
      "با فرم محصول شروع کنید. داخل هر خانواده، نتایج را با گرید، استاندارد و ابعاد موردنیاز محدود کنید.",
    featuredIntro: "گرید، ابعاد و شرایط استعلام هر قلم را در صفحهٔ محصول بررسی کنید.",
    fieldGuide: "پیش از انتخاب استیل",
    guideIntro: "سه مشخصه را پیش از ارسال درخواست روشن کنید تا مقایسهٔ گزینه‌ها و بررسی استعلام ساده‌تر شود.",
    guide: [
      {
        title: "گرید را از کاربرد شروع کنید",
        body: "نوع محیط کار، تماس با رطوبت یا مواد شیمیایی و نیاز به جوشکاری را در نظر بگیرید. اگر نقشه یا استاندارد پروژه گرید را تعیین کرده، همان عبارت کامل را وارد کنید. اگر انتخاب باز است، شرایط کار را در پیام توضیح دهید تا گزینه‌ها بر همان اساس بررسی شوند.",
      },
      {
        title: "ابعاد را با واحد و اولویت بنویسید",
        body: "برای ورق، ضخامت و ابعاد برش را بنویسید. برای لوله، قطر خارجی، ضخامت جداره و طول را جداگانه اعلام کنید. اگر بعضی ابعاد قابل تغییرند، آن‌ها را از ابعاد قطعی نقشه جدا کنید. پرداخت سطح را هم در صورت اهمیت ذکر کنید.",
      },
      {
        title: "مقدار، زمان و مدرک را مشخص کنید",
        body: "کنار هر قلم، مقدار و واحد خرید را ثبت کنید. مقصد، بازهٔ تحویل و نیاز به گواهی متریال یا برگهٔ مشخصات را در توضیحات اضافه کنید تا بررسی استعلام بر اساس نیاز واقعی پروژه انجام شود.",
      },
    ],
    orderIntro:
      "اقلام و مقدار را در یک درخواست جمع کنید. پس از بررسی فروش، پیش‌فاکتور را با شرایط پروژه تطبیق دهید و تصمیم بگیرید.",
    contactHeading: "دربارهٔ نیاز پروژه صحبت کنیم",
    contactIntro:
      "اگر دربارهٔ انتخاب متریال، مشخصات یک محصول یا وضعیت استعلام سؤال دارید، جزئیات را برای تیم فروش بفرستید.",
    contactBrief: "برای شروع، چه اطلاعاتی لازم است؟",
    contactBriefIntro:
      "اطلاعاتی را که در اختیار دارید در پیام وارد کنید. برای پیگیری درخواست قبلی، شمارهٔ استعلام کافی است.",
    contactBriefItems: [
      "نام محصول، گرید یا استاندارد موردنظر",
      "ابعاد، پرداخت سطح، مقدار و واحد خرید",
      "مقصد و بازهٔ تحویل یا شمارهٔ استعلام قبلی",
    ],
    contactFormIntro: "نام، ایمیل و شرح درخواست را وارد کنید تا پاسخ از طریق ایمیل قابل پیگیری باشد.",
    messagePlaceholder: "مثلاً ورق ۳۱۶L با ضخامت ۲ میلی‌متر برای یک قطعهٔ جوشکاری‌شده نیاز دارم.",
    contactMethods: "راه‌های ارتباط با فروش",
    contactLabels: ["ایمیل", "تلفن", "نشانی"],
    openProducts: "مشاهدهٔ محصولات",
    arrowToSection: "مرور خانواده‌های محصول",
  },
  en: {
    heroAccent: "for fabrication",
    heroBody:
      "Compare sheet, coil, round bar, welded pipe and seamless pipe by specification, then request a quote for your project.",
    familiesIntro: "Start with the product form, then narrow the options by grade, standard and dimensions.",
    featuredIntro: "Open an item to verify its grade, dimensions and quotation details.",
    fieldGuide: "Before you choose stainless steel",
    guideIntro: "Clarify these three details before requesting a quote so you can compare suitable options.",
    guide: [
      {
        title: "Start with the application",
        body: "Consider the working environment, exposure to moisture or chemicals, and any welding requirements. If the drawing or project standard specifies a grade, include the full designation. If the grade is open, describe the working conditions so the options can be reviewed against them.",
      },
      {
        title: "State dimensions with units and priorities",
        body: "For sheet, include thickness and cut dimensions. For pipe, list the outside diameter, wall thickness and length separately. Separate flexible dimensions from fixed drawing requirements, and specify a surface finish if it matters to the application.",
      },
      {
        title: "Include quantity, timing and documents",
        body: "Give the quantity and purchasing unit for each item. Add the delivery destination, timing and any certificate or data-sheet requirements to the notes so the quote can be assessed against your project needs.",
      },
    ],
    orderIntro:
      "Collect the items and quantities in one request. Once sales reviews it, compare the pro forma invoice against your project requirements.",
    contactHeading: "Tell us what your project needs",
    contactIntro:
      "Send sales your material requirements, a question about a product, or the reference for an existing request.",
    contactBrief: "What to include in your message",
    contactBriefIntro:
      "Share the details you already have. For an existing request, include your quotation reference.",
    contactBriefItems: [
      "Product name, grade or applicable standard",
      "Dimensions, finish, quantity and purchasing unit",
      "Delivery destination and timing, or your existing quotation reference",
    ],
    contactFormIntro: "Include your name, email and requirements so sales can follow up by email.",
    messagePlaceholder: "For example, I need 2 mm 316L sheet for a welded part.",
    contactMethods: "Contact sales directly",
    contactLabels: ["Email", "Phone", "Address"],
    openProducts: "View products",
    arrowToSection: "Browse product families",
  },
  "zh-CN": {
    heroAccent: "用于加工与制造",
    heroBody: "按规格比较板材、卷材、圆棒、焊接管和无缝管，并为您的项目提交询价。",
    familiesIntro: "先选择产品形状，再按牌号、标准和尺寸缩小范围。",
    featuredIntro: "打开产品页面，查看牌号、尺寸和询价信息。",
    fieldGuide: "选购不锈钢前",
    guideIntro: "询价前明确以下三点，便于比较材料并审核采购需求。",
    guide: [
      {
        title: "从使用场景确定牌号",
        body: "考虑使用环境、潮湿或化学物质接触情况以及焊接需求。如图纸或项目标准已规定牌号，请写明完整牌号。如尚未确定，请说明工况，以便据此评估可选材料。",
      },
      {
        title: "写清尺寸、单位和优先级",
        body: "板材请注明厚度和切割尺寸。管材请分别注明外径、壁厚和长度。区分可调整尺寸与图纸的固定要求，并在需要时注明表面处理。",
      },
      {
        title: "注明数量、交付和文件要求",
        body: "请为每项产品填写采购数量和单位，并在备注中提供交货地点、时间范围以及是否需要材质证明或技术数据表。",
      },
    ],
    orderIntro: "把产品和数量汇总到一份询价单。销售审核后，可根据项目要求核对形式发票。",
    contactHeading: "告诉我们您的项目需求",
    contactIntro: "请向销售团队发送材料需求、产品问题或已有询价的编号。",
    contactBrief: "留言时可提供哪些信息？",
    contactBriefIntro: "请填写您手头已有的信息。跟进已提交的询价时，请注明编号。",
    contactBriefItems: [
      "产品名称、材料牌号或适用标准",
      "尺寸、表面处理、数量和采购单位",
      "交付地点和时间，或已有询价的编号",
    ],
    contactFormIntro: "请填写姓名、电子邮箱和具体需求，方便销售团队通过邮件跟进。",
    messagePlaceholder: "例如，我需要 2 毫米厚的 316L 不锈钢板，用于焊接部件。",
    contactMethods: "直接联系销售",
    contactLabels: ["电子邮箱", "电话", "地址"],
    openProducts: "查看产品",
    arrowToSection: "浏览产品系列",
  },
};

export const getEditorial = (locale: Locale) => editorial[locale];
