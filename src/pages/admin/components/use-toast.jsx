import { useCallback, useEffect, useRef, useState } from 'react';

import { Icon } from '../../../design-system/Icon.jsx';

/** Toast messages: `const toast = useToast(); toast.success('...')` and render `{toast.element}`. */
export function useToast() {
  const [message, setMessage] = useState(null);
  const timer = useRef(null);
  const show = useCallback((text, tone) => {
    window.clearTimeout(timer.current);
    setMessage({ text, tone, key: Date.now() });
    timer.current = window.setTimeout(() => setMessage(null), tone === 'error' ? 6000 : 3500);
  }, []);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const success = useCallback((text) => show(text, 'success'), [show]);
  const error = useCallback((text) => show(text, 'error'), [show]);
  const element = (
    <div className="adm-toast-region" role="status" aria-live="polite">
      {message ? (
        <div key={message.key} className={`adm-toast adm-toast--${message.tone}`}>
          <Icon name={message.tone === 'error' ? 'error' : 'check_circle'} size={20} />
          {message.text}
        </div>
      ) : null}
    </div>
  );
  return { success, error, element };
}
