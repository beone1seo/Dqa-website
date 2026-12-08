/** Optional single choice; clicking the selected chip clears it. */
export function ChoiceChips({ label, options, value, onChange, disabled = false }) {
  return (
    <fieldset className="choice-chips" disabled={disabled}>
      <legend className="dqa-field__label">
        {label} <span className="text-caption muted">(اختياري)</span>
      </legend>
      <div className="choice-chips__list" role="radiogroup">
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={selected}
              className={`chip${selected ? ' is-selected' : ''}`}
              onClick={() => onChange(selected ? null : option.value)}>
              {option.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
