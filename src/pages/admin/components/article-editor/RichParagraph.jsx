import { useId, useLayoutEffect, useRef, useState } from 'react';

import { Icon } from '../../../../design-system/Icon.jsx';
import { domToRuns, LIMITS, paragraphLength, runsToHtml } from './article-editor-utils.js';
import { LinkDialog } from './LinkDialog.jsx';

/**
 * One paragraph of an article: text with bold parts and links (internal pages of the site or
 * external websites). The value is a list of runs; the editable area only ever holds text,
 * <strong>, <a href> and line breaks (pasted content is inserted as plain text, drops are refused),
 * and is read back into runs after every change.
 *
 *  - Bold: Ctrl/⌘+B or the B button, on the selected text.
 *  - Link: select text, then "رابط" (Ctrl/⌘+K). Clicking inside a link and "رابط" edits it.
 *  - Enter adds a line break inside the paragraph.
 */
export function RichParagraph({ value, onChange, label, error, linkTargets, readOnly = false }) {
  const ref = useRef(null);
  const emitted = useRef(null);
  const savedRange = useRef(null);
  const [linkDialog, setLinkDialog] = useState(null);
  const [focused, setFocused] = useState(false);
  const labelId = useId();
  const errorId = useId();

  // Show the value when it did not come from this editor (first render, undo of a block move...).
  useLayoutEffect(() => {
    const json = JSON.stringify(value ?? []);
    if (json !== emitted.current && ref.current) {
      ref.current.innerHTML = runsToHtml(value);
      emitted.current = json;
    }
  }, [value]);

  const read = () => {
    if (!ref.current) return;
    const runs = domToRuns(ref.current);
    const json = JSON.stringify(runs);
    if (json === emitted.current) return;
    emitted.current = json;
    onChange(runs);
  };

  const selectionInside = () => {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return null;
    const range = selection.getRangeAt(0);
    return ref.current?.contains(range.commonAncestorContainer) ? range : null;
  };

  const linkAt = (range) => {
    let node = range?.startContainer ?? null;
    while (node && node !== ref.current) {
      if (node.nodeType === Node.ELEMENT_NODE && node.tagName === 'A') return node;
      node = node.parentNode;
    }
    return null;
  };

  const bold = () => {
    ref.current?.focus();
    document.execCommand('bold');
    read();
  };

  const openLink = () => {
    const range = selectionInside();
    const anchor = linkAt(range);
    if (!range || (range.collapsed && !anchor)) {
      setLinkDialog({ error: true });
      return;
    }
    if (anchor && range.collapsed) {
      // Editing a link: the whole link is the target.
      const whole = document.createRange();
      whole.selectNodeContents(anchor);
      savedRange.current = whole;
    } else {
      savedRange.current = range.cloneRange();
    }
    setLinkDialog({ href: anchor?.getAttribute('href') ?? '' });
  };

  const restore = () => {
    const selection = window.getSelection();
    if (!savedRange.current || !selection) return false;
    ref.current?.focus();
    selection.removeAllRanges();
    selection.addRange(savedRange.current);
    return true;
  };

  const applyLink = (href) => {
    setLinkDialog(null);
    if (!restore()) return;
    if (href) document.execCommand('createLink', false, href);
    else document.execCommand('unlink');
    savedRange.current = null;
    read();
  };

  const onKeyDown = (event) => {
    const mod = event.ctrlKey || event.metaKey;
    if (event.key === 'Enter') {
      event.preventDefault();
      document.execCommand('insertLineBreak');
      read();
    } else if (mod && event.key.toLowerCase() === 'b') {
      event.preventDefault();
      bold();
    } else if (mod && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      openLink();
    } else if (mod && (event.key.toLowerCase() === 'i' || event.key.toLowerCase() === 'u')) {
      // Only bold and links exist in articles.
      event.preventDefault();
    }
  };

  const onPaste = (event) => {
    event.preventDefault();
    const text = event.clipboardData.getData('text/plain');
    if (text) document.execCommand('insertText', false, text.replace(/\r\n?/g, '\n'));
    read();
  };

  // Keep focus (and the selection) in the text when a toolbar button is pressed.
  const keepSelection = (event) => event.preventDefault();

  const length = paragraphLength(value);
  return (
    <div className={`adm-rich${focused ? ' is-focused' : ''}${error ? ' is-invalid' : ''}`}>
      <span id={labelId} className="adm-sr-only">
        {label}
      </span>
      <div className="adm-rich__toolbar" role="toolbar" aria-label="تنسيق الفقرة" hidden={readOnly}>
        <button type="button" className="adm-rich__tool" onMouseDown={keepSelection} onClick={bold} title="غامق (Ctrl+B)" aria-label="غامق">
          <Icon name="format_bold" size={20} />
        </button>
        <button type="button" className="adm-rich__tool" onMouseDown={keepSelection} onClick={openLink} title="رابط (Ctrl+K)" aria-label="إضافة أو تعديل رابط">
          <Icon name="link" size={20} />
          <span>رابط</span>
        </button>
        <span className={`adm-rich__count${length > LIMITS.paragraph ? ' is-over' : ''}`}>
          {length.toLocaleString('ar-EG')} / {LIMITS.paragraph.toLocaleString('ar-EG')}
        </span>
      </div>
      <div
        ref={ref}
        className="adm-rich__area"
        contentEditable={!readOnly}
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-labelledby={labelId}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        data-placeholder="اكتب الفقرة هنا…"
        dir="auto"
        onInput={read}
        onBlur={() => (setFocused(false), read())}
        onFocus={() => setFocused(true)}
        onKeyDown={onKeyDown}
        onPaste={onPaste}
        onDrop={(event) => event.preventDefault()}
      />
      {error ? (
        <p id={errorId} className="adm-field__error">
          {error}
        </p>
      ) : null}
      <LinkDialog
        open={Boolean(linkDialog)}
        needsSelection={Boolean(linkDialog?.error)}
        initialHref={linkDialog?.href ?? ''}
        targets={linkTargets}
        onClose={() => setLinkDialog(null)}
        onApply={applyLink}
      />
    </div>
  );
}
