import { useEffect, useState } from 'react';

import { documentsApi } from '../../api/documents/index.js';
import { requestsApi } from '../../api/requests/index.js';
import { FormAlert } from '../../components/shared/AuthBits.jsx';
import { SkeletonGroup, SkeletonText } from '../../components/shared/Skeleton.jsx';
import { Checkbox } from '../../components/ui/index.js';
import { Icon } from '../../design-system/Icon.jsx';
import { DocumentUploadForm } from '../documents/DocumentUploadForm.jsx';
import { formatBytes } from '../documents/documentFormat.js';

const MODES = [
  { value: 'upload', label: 'رفع مستند جديد', icon: 'upload_file' },
  { value: 'library', label: 'اختيار من مستنداتي', icon: 'folder_open' },
];

/**
 * Adds documents to a request: a new upload (also saved in "مستنداتي") or documents already there.
 * The backend only accepts the customer's own documents, while the request still takes them.
 */
export function AttachDocuments({ requestId, attached, startOpen = false, onAdded }) {
  const [mode, setMode] = useState(startOpen ? 'upload' : null);

  const attach = async (ids) => {
    const detail = await requestsApi.addDocuments(requestId, ids);
    setMode(null);
    onAdded(detail);
  };

  return (
    <div className="req-attach">
      <div className="req-attach__modes">
        {MODES.map((item) => (
          <button key={item.value} type="button" className={`mydocs-btn mydocs-btn--${mode === item.value ? 'primary' : 'outline'}`} aria-expanded={mode === item.value} onClick={() => setMode(mode === item.value ? null : item.value)}>
            <Icon name={item.icon} size={20} />
            <span>{item.label}</span>
          </button>
        ))}
      </div>
      {mode === 'upload' ? <DocumentUploadForm submitLabel="رفع وإضافة للطلب" onSaved={(document) => attach([document.id])} /> : null}
      {mode === 'library' ? <Library attached={attached} onAttach={attach} /> : null}
    </div>
  );
}

function Library({ attached, onAttach }) {
  const [state, setState] = useState({ status: 'loading', items: [], error: null });
  const [chosen, setChosen] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    documentsApi
      .list({ limit: 50 })
      .then(({ items }) => active && setState({ status: 'ready', items, error: null }))
      .catch((failure) => active && setState({ status: 'error', items: [], error: failure }));
    return () => {
      active = false;
    };
  }, []);

  if (state.status === 'loading') {
    return (
      <SkeletonGroup label="جارٍ تحميل مستنداتك">
        <SkeletonText lineHeight={32} lines={3} />
      </SkeletonGroup>
    );
  }
  if (state.status === 'error') return <FormAlert message={state.error?.message || 'تعذر تحميل مستنداتك'} />;

  const already = new Set(attached.map((doc) => doc.id));
  const available = state.items.filter((doc) => !already.has(doc.id));
  if (!available.length) return <p className="mydocs-muted">لا توجد مستندات أخرى في «مستنداتي»، ارفع مستنداً جديداً.</p>;

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await onAttach(chosen);
    } catch (failure) {
      setError(failure?.message || 'تعذر إضافة المستندات');
      setBusy(false);
    }
  };

  return (
    <div className="req-library">
      {available.map((doc) => (
        <Checkbox
          key={doc.id}
          checked={chosen.includes(doc.id)}
          disabled={busy}
          onChange={() => setChosen((ids) => (ids.includes(doc.id) ? ids.filter((id) => id !== doc.id) : [...ids, doc.id]))}>
          {`${doc.name} (${doc.categoryLabel} · ${formatBytes(doc.size)})`}
        </Checkbox>
      ))}
      <FormAlert message={error} />
      <button type="button" className="mydocs-btn mydocs-btn--primary" onClick={() => void submit()} disabled={!chosen.length || busy} aria-busy={busy || undefined}>
        {busy ? 'جارٍ الإضافة...' : 'إضافة للطلب'}
      </button>
    </div>
  );
}
