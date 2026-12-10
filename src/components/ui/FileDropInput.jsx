import { forwardRef, useId, useState } from 'react';

import { Icon } from '../../design-system/Icon.jsx';

/**
 * File chooser with a drop zone: click to pick or drag a file onto it. Controlled: `onSelect(file)`
 * receives the chosen File (connect it with React Hook Form `useController`). Shows the label,
 * error (red border) and disabled states of the input standard; keyboard focus gets the orange
 * focus border. The selected-file card is drawn by the caller.
 *
 * @param {object} props
 * @param {string} [props.label]
 * @param {string} props.title          Main text of the drop zone.
 * @param {string} [props.hint]         Second line (accepted types, size limit).
 * @param {string} [props.accept]
 * @param {string} [props.error]
 * @param {boolean} [props.disabled]
 * @param {(file: File) => void} props.onSelect
 * @param {() => void} [props.onBlur]
 */
export const FileDropInput = forwardRef(function FileDropInput({ label, title, hint, accept, error, disabled = false, onSelect, onBlur, name }, ref) {
  const id = useId();
  const errorId = `${id}-error`;
  const [dragging, setDragging] = useState(false);

  const pick = (file) => {
    if (!file || disabled) return;
    onSelect(file);
    onBlur?.();
  };

  return (
    <div className="dqa-field">
      {label && (
        <span className="dqa-field__label" id={`${id}-label`}>
          {label}
        </span>
      )}
      <label
        htmlFor={id}
        className={`dqa-drop${dragging ? ' is-dragging' : ''}${error ? ' is-invalid' : ''}${disabled ? ' is-disabled' : ''}`}
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          pick(event.dataTransfer.files?.[0]);
        }}>
        <span className="dqa-drop__icon">
          <Icon name="cloud_upload" size={30} />
        </span>
        <span className="dqa-drop__title">{title}</span>
        {hint && <span className="dqa-drop__hint">{hint}</span>}
        <input
          ref={ref}
          id={id}
          name={name}
          type="file"
          accept={accept}
          className="dqa-drop__input"
          disabled={disabled}
          aria-labelledby={label ? `${id}-label` : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          onChange={(event) => {
            pick(event.target.files?.[0]);
            event.target.value = ''; // the same file can be chosen again after removing it
          }}
        />
      </label>
      {error && (
        <p id={errorId} className="dqa-field__error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
});
