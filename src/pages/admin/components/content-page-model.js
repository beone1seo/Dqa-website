/** Data helpers of the content page editor ("إدارة الصفحات"): labels, new items, API payload. */

export const SECTION_LABELS = {
  hero: { label: 'واجهة الصفحة', icon: 'web_asset', hint: 'شريط كحلي بشارة وعنوان رئيسي ونص وصورة اختيارية.' },
  content: { label: 'قسم محتوى', icon: 'article', hint: 'بطاقة بعنوان وأيقونة ومحتوى: فقرات، عناوين فرعية، قوائم، صور، ملاحظات.' },
  features: { label: 'بطاقات مميزات', icon: 'view_module', hint: 'عنوان ومجموعة بطاقات مرقّمة (أيقونة، عنوان، نص).' },
  spotlight: { label: 'قسم مميز', icon: 'star', hint: 'شريط كحلي: عنوان صغير، اسم ووصف بأيقونة، سطر ختامي وزر.' },
};
/** On the legal pages a content section is one numbered clause. */
export const LEGAL_SECTION = { label: 'بند', icon: 'gavel', hint: 'بند مرقّم من الوثيقة: عنوان ومحتوى.' };

export const BLOCK_LABELS = {
  paragraph: { label: 'فقرة', icon: 'notes' },
  heading: { label: 'عنوان فرعي', icon: 'title' },
  list: { label: 'قائمة', icon: 'format_list_bulleted' },
  image: { label: 'صورة', icon: 'image' },
  note: { label: 'ملاحظة بارزة', icon: 'info' },
};
export const LIST_STYLE_LABELS = { bullet: 'نقاط', check: 'علامات صح', number: 'مرقّمة' };
export const TONE_LABELS = { orange: 'برتقالي', navy: 'كحلي' };
export const CTA_LABELS = { contact: 'تواصل معنا (الصفحة الرئيسية)', services: 'جميع الخدمات', 'health-check': 'الفحص السريع', register: 'إنشاء حساب' };

/** Short random id ([A-Za-z0-9], unique enough inside one page; the backend checks uniqueness). */
export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`.slice(0, 16);

export const newBlock = (type) => {
  switch (type) {
    case 'list':
      return { id: newId(), type, style: 'bullet', items: [''] };
    case 'image':
      return { id: newId(), type, url: '', alt: '', caption: '' };
    default:
      return { id: newId(), type, text: '' };
  }
};
export const newFeature = () => ({ id: newId(), icon: 'verified', tone: 'orange', title: '', text: '' });

export function newSection(type, legal) {
  switch (type) {
    case 'hero':
      return { id: newId(), type, badge: '', title: '', subtitle: '' };
    case 'features':
      return { id: newId(), type, title: '', items: [newFeature()] };
    case 'spotlight':
      return { id: newId(), type, badge: '', title: '', subtitle: '', icon: 'person_check', footnote: '', cta: { label: '', target: 'contact' } };
    default:
      return legal
        ? { id: newId(), type: 'content', title: '', highlight: false, blocks: [newBlock('paragraph')] }
        : { id: newId(), type: 'content', title: '', icon: 'info', blocks: [newBlock('paragraph')] };
  }
}

/** Editor state -> API body: empty optional parts dropped, list lines cleaned. */
export function toPayload(content, legal) {
  const sections = content.sections.map((section) => {
    const s = { ...section };
    if (s.type === 'hero' && !s.image?.url) delete s.image;
    if (s.type === 'spotlight' && !s.cta?.label?.trim()) delete s.cta;
    if (s.type === 'content') {
      if (legal) delete s.icon;
      else delete s.highlight;
      s.blocks = (s.blocks ?? []).map((block) => (block.type === 'list' ? { ...block, items: block.items.map((item) => item.trim()).filter(Boolean) } : block));
    }
    return s;
  });
  return { ...content, sections };
}
