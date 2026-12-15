import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

import { Icon } from '../../design-system/Icon.jsx';
import { SiteLayout } from '../../layouts/SiteLayout.jsx';
import { ROUTES } from '../../routes/routeConfig.js';
import { AccountTabs, ActionLink, Toast } from './DocumentsBits.jsx';
import { DocumentUploadForm } from './DocumentUploadForm.jsx';

const TOAST_MS = 3500;

/**
 * Add Document (/documents/new, signed-in customers). Design: dqa_web_add_document_desktop.html.
 * React Hook Form + Zod through the shared useAuthForm; the file goes to the existing upload API
 * (POST /api/documents, multipart) with progress. Nothing is stored in the browser or in a
 * public folder: the backend keeps the file in private storage under a server-generated name.
 */
export default function AddDocumentPage() {
  const [saved, setSaved] = useState(null); // name of the last saved document
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);
  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  const onSaved = (document) => {
    setSaved(document.name);
    window.clearTimeout(toastTimer.current);
    setToast({ text: 'تم حفظ المستند بنجاح', tone: 'success' });
    toastTimer.current = window.setTimeout(() => setToast(null), TOAST_MS);
  };

  return (
    <SiteLayout>
      <div className="mydocs">
        <AccountTabs end={<ActionLink to={ROUTES.myDocuments} icon="arrow_forward" variant="outline" title="الرجوع إلى قائمة مستنداتك دون رفع">رجوع إلى مستنداتي</ActionLink>} />

        <section className="mydocs-card mydocs-head">
          <nav aria-label="مسار التنقل" className="mydocs-crumbs">
            <Link title="الرجوع إلى قائمة مستنداتي" to={ROUTES.myDocuments}>مستنداتي</Link>
            <Icon name="chevron_left" size={16} />
            <span aria-current="page">إضافة مستند جديد</span>
          </nav>
          <h1 className="mydocs-title">إضافة مستند جديد</h1>
          <p className="mydocs-muted">ارفع ملفاتك بصيغة PDF أو صورة بسهولة وأمان لربطها بحسابك.</p>
        </section>

        <div className="mydocs-add">
          <DocumentUploadForm
            className="mydocs-card"
            onStart={() => setSaved(null)}
            onSaved={onSaved}
            cancel={(submitting) => (
              <Link title="إلغاء رفع المستند والرجوع إلى مستنداتي" to={ROUTES.myDocuments} className="mydocs-btn mydocs-btn--outline mydocs-btn--lg" aria-disabled={submitting || undefined} onClick={(event) => submitting && event.preventDefault()}>
                إلغاء
              </Link>
            )}>
            {saved ? (
              <div className="mydocs-success-box" role="status">
                <div className="mydocs-success-box__title">
                  <Icon name="check_circle" size={24} />
                  <p>تم حفظ المستند بنجاح</p>
                </div>
                <p className="mydocs-success-box__text">{`تمت إضافة "${saved}" إلى قائمة مستنداتك بنجاح ويمكنك الوصول إليه في أي وقت.`}</p>
                <ActionLink to={ROUTES.myDocuments} icon="arrow_back" title="عرض المستند الذي رفعته في مستنداتي">العودة إلى مستنداتي</ActionLink>
              </div>
            ) : null}
          </DocumentUploadForm>

          <aside className="mydocs-tips">
            <div className="mydocs-tips__head">
              <Icon name="shield_lock" size={24} />
              <h2>إرشادات الرفع الآمن</h2>
            </div>
            <ul>
              <li>
                <Icon name="check_circle" size={18} />
                <span>تأكد من وضوح كافة الأرقام والأختام الرسمية داخل المستند.</span>
              </li>
              <li>
                <Icon name="check_circle" size={18} />
                <span>تُحفظ جميع الملفات بسرية تامة داخل حسابك، ولا يطّلع عليها غيرك وفريق دقة.</span>
              </li>
              <li>
                <Icon name="check_circle" size={18} />
                <span>لمراجعة مستنداتك من فريق دقة، أرفقها بطلب مراجعة بعد حفظها.</span>
              </li>
            </ul>
          </aside>
        </div>
      </div>
      <Toast toast={toast} />
    </SiteLayout>
  );
}
