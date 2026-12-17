
import { ROUTES } from '../../routes/routeConfig.js';

export const SECTION_IDS = {
  top: 'top',
  services: 'services',
  healthCheck: 'health-check',
  why: 'why-dqa',
  steps: 'how-it-works',
  about: 'about',
  pricing: 'pricing',
  calculator: 'calculator',
  contact: 'contact',
};

/**
 * Navigation of the Home page, in the mobile menu's order. On desktops (`desktop`), as in the site
 * header: 'direct' = always a visible link; 'wide' = a visible link from 1280px, inside "المزيد"
 * below; 'more' = inside "المزيد".
 */
export const NAV_ITEMS = [
  { id: SECTION_IDS.top, label: 'الرئيسية', desktop: 'more' },
  { id: SECTION_IDS.services, label: 'جميع الخدمات', desktop: 'direct' },
  // The quick health check is its own page (questions from the backend), not the Home teaser section.
  { id: SECTION_IDS.healthCheck, label: 'الفحص السريع', route: ROUTES.healthCheck, desktop: 'wide' },
  // من نحن is its own content page (content and address managed in the Dashboard, by key).
  { id: SECTION_IDS.about, label: 'من نحن', pageKey: 'about', desktop: 'more' },
  // أسعارنا is its own page (prices from the backend, managed in "إدارة الأسعار").
  { id: SECTION_IDS.pricing, label: 'أسعارنا', route: ROUTES.pricing, desktop: 'wide' },
  // "الآلة الحاسبة" opens the tax calculators directly (calculators managed in "إدارة الآلة الحاسبة").
  { id: SECTION_IDS.calculator, label: 'الآلة الحاسبة', route: ROUTES.calculatorTax, desktop: 'direct' },
  // Their own pages (header from "إدارة الصفحات").
  { id: 'financial-advisor', label: 'المستشار المالي', route: ROUTES.financialAdvisor, desktop: 'direct' },
  { id: 'financial-references', label: 'المراجع المالي والضريبي', route: ROUTES.financialReferences, desktop: 'direct' },
  // "المقالات" is its own page (articles managed in the Dashboard).
  { id: 'articles', label: 'المقالات', route: ROUTES.articles, desktop: 'more' },
  // تواصل معنا is its own page (contact details from the backend, and the contact form).
  { id: SECTION_IDS.contact, label: 'تواصل معنا', route: ROUTES.contact, desktop: 'more' },
];

// The Home header (badge, title, text, buttons, picture) is managed in "إدارة الصفحات" (page "home").

export const SERVICES = {
  title: 'خدماتنا',
  text: 'كل ما تحتاجه لإدارة أعمالك وحماية استثماراتك في مكان واحد.',
  textShort: 'كل ما تحتاجه لإدارة أعمالك في مكان واحد.',
  more: 'عرض جميع الخدمات',
  moreShort: 'الكل',
  // The service cards themselves come from the backend (GET /api/services), managed in the Admin Dashboard.
  action: 'اكتشف الخدمة',
  actionShort: 'اكتشف',
};

export const HEALTH_CHECK = {
  badge: 'تقييم ذكي في 30 ثانية',
  title: 'مش متأكد من الخدمة المناسبة ليك؟',
  text: 'جاوب على مجموعة من الأسئلة البسيطة، وسيقوم نظام دقة بتحديد الخدمة الأنسب لاحتياجاتك.',
  action: 'ابدأ الفحص السريع',
  imageAlt: 'الفحص الصحي السريع للشركة',
};

export const WHY = {
  title: 'ليه تختار دقة؟',
  text: 'نجمع بين الخبرة المهنية المعتمدة ومواكبة المنظومات الرقمية لحماية أعمالك وتسهيل قراراتك.',
  textShort: 'خبرة مهنية معتمدة ومواكبة رقمية.',
  more: 'عرض الكل',
  items: [
    { icon: 'workspace_premium', tone: 'orange', title: 'خبرة مهنية ومحاسبية', text: 'مراجعة واعتماد القوائم المالية وفقًا لمعايير المحاسبة المصرية بإشراف محاسب قانوني مسجل.', shortText: 'مراجعة واعتماد القوائم المالية بإشراف محاسب قانوني.' },
    { icon: 'hub', tone: 'navy', title: 'حلول مالية وضريبية متكاملة', short: 'حلول مالية متكاملة', text: 'منظومة شاملة تبدأ من تأسيس الشركة وحتى الإدارة المحاسبية والتأمينية الشهرية.', shortText: 'من تأسيس الشركة وحتى الإدارة المحاسبية الشهرية.' },
    { icon: 'devices', tone: 'orange', title: 'متابعة الالتزامات والمنظومات الرقمية', short: 'المنظومات الرقمية', text: 'إدارة احترافية لملفاتك على منظومة الأعمال الضريبية والفاتورة والإيصال الإلكتروني والمرتبات.', shortText: 'إدارة احترافية للفاتورة والإيصال الإلكتروني والمرتبات.' },
    { icon: 'support_agent', tone: 'navy', title: 'دعم واستشارات متخصصة', text: 'استشارات واضحة وتوجيه مباشر لمساعدتك على اختيار الإجراء الصحيح لنشاطك.', mobile: false },
    { icon: 'shield', tone: 'orange', title: 'حماية أعمالك وتقليل المخاطر', short: 'تقليل المخاطر', text: 'حماية الشركات ورواد الأعمال من مخاطر الفحص والغرامات عبر التزام دقيق ومنتظم بالمواعيد والإجراءات القانونية.', shortText: 'حماية الشركات من مخاطر الفحص والغرامات القانونية.', wide: true },
  ],
};

export const STEPS = {
  title: 'ابدأ مع دقة في خطوات بسيطة',
  titleShort: 'ابدأ مع دقة في خطوات',
  text: 'مسار واضح يوصّلك للخدمة والتوصية المناسبة خلال دقائق.',
  textShort: 'مسار واضح يوصّلك للخدمة خلال دقائق.',
  items: [
    { title: 'اختار الخدمة المناسبة', short: 'اختار الخدمة', text: 'استعرض خدماتنا أو ابدأ من الفحص السريع لتحديد مسارك.', shortText: 'استعرض خدماتنا أو ابدأ الفحص السريع.' },
    { title: 'جاوب على الأسئلة', text: 'أجب عن أسئلة بسيطة تحدد طبيعة نشاطك واحتياجاتك بدقة.', shortText: 'حدد طبيعة نشاطك واحتياجاتك بدقة.' },
    { title: 'اعرف التوصية المناسبة لحالتك', short: 'اعرف التوصية', text: 'احصل على توصية واضحة بالخدمة والخطوات المطلوبة لشركتك.', shortText: 'احصل على توصية واضحة لشركتك.' },
    { title: 'تواصل مع خبراء دقة', short: 'تواصل مع الخبراء', text: 'اختر وسيلة التواصل المناسبة أو احجز موعدًا مع فريقنا.', shortText: 'احجز موعدًا مع فريقنا المختص.' },
  ],
};

export const ABOUT = {
  eyebrow: 'عن مكتب دقة',
  title: 'دقة للحلول المالية والمراجعة',
  text: 'مكتب دقة للحلول المالية والمراجعة، يقوده الأستاذ أحمد سعيد، مراقب حسابات شركات مساهمة ومحاسب قانوني مسجل بسجل المحاسبين والمراجعين. نقدم منظومة متكاملة من الخدمات المحاسبية والضريبية والقانونية المصممة خصيصًا لحماية الشركات ورواد الأعمال من مخاطر الفحص والغرامات، ومساعدتهم على اتخاذ قرارات مالية دقيقة.',
  action: 'اعرف المزيد عنا',
  points: [
    { icon: 'verified', tone: 'orange', label: 'اعتماد مهني رفيع' },
    { icon: 'devices', tone: 'navy', label: 'مواكبة المنظومات الرقمية' },
    { icon: 'hub', tone: 'orange', label: 'حلول شاملة تحت سقف واحد' },
  ],
};

export const PRICING = {
  title: 'أسعار خدماتنا',
  text: 'تعرف على أسعارنا الاسترشادية واختار الخدمة المناسبة لاحتياجاتك.',
  textShort: 'أسعارنا الاسترشادية لخدماتنا.',
  more: 'عرض جميع الأسعار',
  moreShort: 'عرض الكل',
  from: 'تبدأ من',
  items: [
    { category: 'تأسيس الشركات', title: 'تأسيس الشركات والتعديلات القانونية', short: 'تأسيس الشركات والتعديلات', text: 'منشأة فردية، شركة شخص واحد، شركة ذات مسؤولية محدودة، وشركة مساهمة.', shortText: 'منشأة فردية، شركة شخص واحد، وذات مسؤولية محدودة.', price: '4,000 جنيه مصري', priceShort: '4,000 جنيه' },
    { category: 'الالتزامات الشهرية', title: 'باقات الإدارة المحاسبية المستمرة', short: 'الإدارة المحاسبية المستمرة', text: 'باقة رواد الأعمال، الباقة الفضية، الباقة الذهبية، وباقة الإشراف المالي.', shortText: 'باقة رواد الأعمال، الفضية، الذهبية، والإشراف المالي.', price: '2,500 جنيه مصري شهريًا', priceShort: '2,500 جنيه / شهر' },
    { category: 'الإقرارات الضريبية', title: 'إعداد الإقرارات الضريبية المستقلة', text: 'القيمة المضافة، منظومة المرتبات، الخصم والتحصيل، وضريبة الدخل السنوية.', price: '750 جنيه مصري شهريًا', mobile: false },
  ],
  note: 'أسعار استرشادية قابلة للتعديل: الأسعار الموضحة هي الحد الأدنى لأتعاب المكتب للملفات البسيطة، ولا تشمل الرسوم الحكومية أو الضرائب.',
};

export const CONTACT_CTA = {
  title: 'خلّي خبراء دقة يساعدوك في إدارة أعمالك',
  text: 'ابدأ رحلتك مع دقة واحصل على الدعم المالي والمحاسبي المناسب لنشاطك.',
  primary: 'احجز استشارتك',
  secondary: 'تواصل معنا',
};

export const FOOTER = {
  about: 'دقة للحلول المالية والمراجعة — شريكك المالي والقانوني لنمو أعمالك بأمان.',
  quickLinks: 'روابط سريعة',
  services: 'الخدمات الرئيسية',
  contact: 'التواصل والشروط',
  rights: 'DQA — دقة للحلول المالية والمراجعة. جميع الحقوق محفوظة.',
  login: 'تسجيل الدخول إلى حسابك',
};
