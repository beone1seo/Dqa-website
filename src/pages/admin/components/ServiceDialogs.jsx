import { useEffect, useState } from 'react';

import { adminApi } from '../../../api/admin/index.js';
import { Icon } from '../../../design-system/Icon.jsx';
import { Button, Dialog, LoadingState } from './AdminUi.jsx';

// The add / edit form lives in its own file; re-exported here for existing imports.
export { ServiceFormDialog } from './ServiceFormDialog.jsx';

/**
 * Delete with full visibility of the consequences: the sub-services removed with it and the
 * health-check answers that will be reset to "not configured".
 */
export function DeleteServiceDialog({ service, onClose, onDeleted }) {
  const [impact, setImpact] = useState(null);
  const [error, setError] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!service) return undefined;
    let active = true;
    const timer = window.setTimeout(() => {
      setImpact(null);
      setError(null);
    }, 0);
    adminApi
      .serviceImpact(service.id)
      .then((data) => active && setImpact(data))
      .catch((err) => active && setError(err));
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [service]);

  const needsForce = impact && (impact.descendantCount > 0 || impact.references.length > 0 || impact.emergencyReferenced);

  const confirm = async () => {
    setDeleting(true);
    setError(null);
    try {
      const result = await adminApi.deleteService(service.id, Boolean(needsForce));
      onDeleted(result);
    } catch (err) {
      if (err?.code === 'SERVICE_IN_USE' && err.details) setImpact(err.details);
      setError(err);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Dialog
      open={Boolean(service)}
      title={`حذف «${service?.title ?? ''}»`}
      onClose={onClose}
      busy={deleting}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={deleting}>
            إلغاء
          </Button>
          <Button variant="danger" icon="delete" busy={deleting} disabled={!impact} onClick={confirm}>
            {needsForce ? 'حذف مع المعالجة' : 'حذف'}
          </Button>
        </>
      }>
      {!impact && !error ? <LoadingState label="جارٍ فحص الارتباطات…" /> : null}
      {error ? (
        <p className="adm-alert" role="alert">
          <Icon name="error" size={18} /> {error.message}
        </p>
      ) : null}
      {impact ? (
        <div className="adm-stack adm-stack--sm">
          {!needsForce ? <p>لا توجد خدمات فرعية أو أسئلة مرتبطة بهذه الخدمة. لا يمكن التراجع عن الحذف.</p> : null}
          {impact.descendantCount > 0 ? (
            <div className="adm-impact">
              <p className="adm-impact__title">
                <Icon name="account_tree" size={18} /> سيتم حذف {impact.descendantCount.toLocaleString('ar-EG')} خدمة فرعية معها:
              </p>
              <ul>
                {impact.descendants.slice(0, 12).map((d, index) => (
                  <li key={`${d.title}-${index}`} style={{ paddingInlineStart: `${(d.depth - 1) * 14}px` }}>
                    {d.title}
                  </li>
                ))}
                {impact.descendants.length > 12 ? <li>…</li> : null}
              </ul>
            </div>
          ) : null}
          {impact.references.length > 0 ? (
            <div className="adm-impact adm-impact--warn">
              <p className="adm-impact__title">
                <Icon name="alt_route" size={18} /> إجابات في الفحص السريع تفتح هذه الخدمة، وستصبح «بدون وجهة» (تختفي من الموقع والتطبيق حتى تختار لها وجهة جديدة):
              </p>
              <ul>
                {impact.references.map((ref) => (
                  <li key={ref.optionId}>
                    «{ref.optionLabel}» في سؤال «{ref.questionText}» ← {ref.serviceTitle}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {impact.emergencyReferenced ? (
            <div className="adm-impact adm-impact--warn">
              <p className="adm-impact__title">
                <Icon name="support_agent" size={18} /> زر شاشة الطوارئ يفتح هذه الخدمة، وسيعود إلى «التواصل مع المكتب».
              </p>
            </div>
          ) : null}
        </div>
      ) : null}
    </Dialog>
  );
}
