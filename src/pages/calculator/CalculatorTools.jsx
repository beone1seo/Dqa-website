import { useState } from 'react';

import { calculatorsApi } from '../../api/calculators/index.js';
import { Button, SelectField, TextField } from '../../components/ui/index.js';
import { Icon } from '../../design-system/Icon.jsx';
import { formatAmount, formatRate } from '../../features/calculators/calculators-store.js';
import { toAsciiDigits } from '../../utils/digits.js';

/**
 * The calculators of "الآلة الحاسبة", one component per kind. They only collect inputs and show
 * what the backend returns (POST /api/calculators/tools/:key/calculate): no rate, threshold, fee
 * or recommendation is computed or stored here.
 */

/** Sends a calculation and keeps its result / errors. */
function useCalculation(toolKey) {
  const [state, setState] = useState({ busy: false, result: null, error: '', fieldErrors: {} });
  const run = async (body) => {
    setState((s) => ({ ...s, busy: true, error: '', fieldErrors: {} }));
    try {
      const data = await calculatorsApi.calculate(toolKey, body);
      setState({ busy: false, result: data.result, error: '', fieldErrors: {} });
    } catch (error) {
      const fieldErrors = error?.fieldErrors ?? {};
      setState({ busy: false, result: null, error: Object.keys(fieldErrors).length ? '' : error?.message || 'تعذر الحساب، حاول مرة أخرى', fieldErrors });
    }
  };
  const reset = () => setState({ busy: false, result: null, error: '', fieldErrors: {} });
  return { ...state, run, reset };
}

/** Typed amount: Arabic digits accepted, separators removed ("" stays empty). */
const cleanAmount = (value) => toAsciiDigits(value).replace(/[,\s٬]/g, '');

function ToolCard({ tool, children }) {
  return (
    <section className="calc-card" aria-labelledby={`calc-${tool.key}`}>
      <header className="calc-card__head">
        <span className="calc-card__icon" aria-hidden="true">
          <Icon name={tool.icon} size={22} />
        </span>
        <span className="calc-card__titles">
          <h2 id={`calc-${tool.key}`} className="calc-card__title">
            {tool.title}
          </h2>
          {tool.description ? <p className="calc-card__desc">{tool.description}</p> : null}
        </span>
      </header>
      {tool.isEnabled ? children : <p className="calc-unavailable">هذه الحاسبة غير متاحة حالياً.</p>}
    </section>
  );
}

function ResultRows({ rows }) {
  return (
    <dl className="calc-result" aria-live="polite">
      {rows.map((row) => (
        <div key={row.label} className={`calc-result__row${row.strong ? ' is-strong' : ''}`}>
          <dt>{row.label}</dt>
          <dd>{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

const egp = (value) => `${formatAmount(value)} جنيه`;

/** Amount + optional option list + "احسب". */
function AmountForm({ tool, amountLabel, optionLabel, options, calculation, onSubmit }) {
  const [amount, setAmount] = useState('');
  const [option, setOption] = useState('');
  const submit = (event) => {
    event.preventDefault();
    onSubmit({ amount: cleanAmount(amount), ...(options ? { option } : {}) });
  };
  const errors = calculation.fieldErrors;
  return (
    <form className="calc-form" onSubmit={submit} noValidate>
      <TextField
        label={amountLabel}
        inputMode="decimal"
        valueDir="ltr"
        valueAlign="left"
        placeholder="0"
        value={amount}
        onChange={(event) => {
          setAmount(event.target.value);
          calculation.reset();
        }}
        error={errors.amount}
        maxLength={20}
        name={`${tool.key}-amount`}
      />
      {options ? (
        <SelectField
          label={optionLabel}
          value={option}
          onChange={(event) => {
            setOption(event.target.value);
            calculation.reset();
          }}
          options={[{ value: '', label: 'اختر من القائمة' }, ...options.map((entry) => ({ value: entry.id, label: entry.label }))]}
          error={errors.option}
        />
      ) : null}
      {calculation.error ? (
        <p className="calc-error" role="alert">
          {calculation.error}
        </p>
      ) : null}
      <div className="calc-form__actions">
        <Button type="submit" label="احسب" icon="calculate" loading={calculation.busy} />
      </div>
    </form>
  );
}

export function SimplifiedTaxTool({ tool }) {
  const calculation = useCalculation(tool.key);
  const result = calculation.result;
  return (
    <ToolCard tool={tool}>
      <AmountForm tool={tool} amountLabel={tool.texts.inputLabel} calculation={calculation} onSubmit={calculation.run} />
      {result ? (
        <ResultRows
          rows={[
            { label: tool.texts.rateLabel, value: result.rateLabel },
            { label: tool.texts.taxLabel, value: result.tax === null ? result.message : egp(result.tax), strong: true },
          ]}
        />
      ) : null}
    </ToolCard>
  );
}

export function WithholdingTaxTool({ tool }) {
  const calculation = useCalculation(tool.key);
  const result = calculation.result;
  return (
    <ToolCard tool={tool}>
      <AmountForm
        tool={tool}
        amountLabel={tool.texts.amountLabel}
        optionLabel={tool.texts.typeLabel}
        options={tool.config.options}
        calculation={calculation}
        onSubmit={calculation.run}
      />
      {result ? (
        <ResultRows
          rows={[
            { label: tool.texts.rateLabel, value: formatRate(result.rate) },
            { label: tool.texts.withheldLabel, value: egp(result.withheld) },
            { label: tool.texts.netLabel, value: egp(result.net), strong: true },
          ]}
        />
      ) : null}
    </ToolCard>
  );
}

export function VatTool({ tool }) {
  const calculation = useCalculation(tool.key);
  const result = calculation.result;
  return (
    <ToolCard tool={tool}>
      <AmountForm
        tool={tool}
        amountLabel={tool.texts.amountLabel}
        optionLabel={tool.texts.categoryLabel}
        options={tool.config.options}
        calculation={calculation}
        onSubmit={calculation.run}
      />
      {result ? (
        <ResultRows
          rows={[
            { label: tool.texts.rateLabel, value: formatRate(result.rate) },
            { label: tool.texts.vatLabel, value: egp(result.vat) },
            { label: tool.texts.totalLabel, value: egp(result.total), strong: true },
          ]}
        />
      ) : null}
    </ToolCard>
  );
}

/** ابدأ_هنا: "your situation" question; the chosen answer's message (an alert for emergencies). */
export function SituationTool({ tool }) {
  const [choice, setChoice] = useState('');
  const options = tool.config?.options ?? [];
  const selected = options.find((option) => option.id === choice);
  return (
    <ToolCard tool={{ ...tool, title: tool.texts.heading || tool.title }}>
      <SelectField
        label={tool.texts.questionLabel}
        value={choice}
        onChange={(event) => setChoice(event.target.value)}
        options={[{ value: '', label: 'اختر من القائمة' }, ...options.map((option) => ({ value: option.id, label: option.label }))]}
      />
      {selected ? (
        <p className={`calc-message${selected.alert ? ' is-alert' : ''}`} role={selected.alert ? 'alert' : 'status'}>
          {selected.message}
        </p>
      ) : null}
    </ToolCard>
  );
}

/** An advisor: its questions, then the backend's recommendation, minimum fee and documents. */
export function AdvisorTool({ tool }) {
  const calculation = useCalculation(tool.key);
  const questions = tool.config?.questions ?? [];
  const [answers, setAnswers] = useState({});
  const complete = questions.every((question) => answers[question.id]);
  const result = calculation.result;

  const submit = (event) => {
    event.preventDefault();
    void calculation.run({ answers });
  };

  return (
    <ToolCard tool={tool}>
      <form className="calc-form" onSubmit={submit} noValidate>
        {questions.map((question, index) => (
          <SelectField
            key={question.id}
            label={`${index + 1}. ${question.label}`}
            value={answers[question.id] ?? ''}
            onChange={(event) => {
              setAnswers((current) => ({ ...current, [question.id]: event.target.value }));
              calculation.reset();
            }}
            options={[{ value: '', label: 'اختر إجابتك' }, ...question.options.map((option) => ({ value: option.id, label: option.label }))]}
            error={calculation.fieldErrors[`answers.${question.id}`]}
          />
        ))}
        {calculation.error ? (
          <p className="calc-error" role="alert">
            {calculation.error}
          </p>
        ) : null}
        <div className="calc-form__actions">
          <Button type="submit" label="اعرض التوصية والأتعاب" icon="fact_check" loading={calculation.busy} disabled={!complete} />
        </div>
      </form>
      {result ? (
        <div className="calc-advice" aria-live="polite">
          {['recommendation', 'fee', 'documents'].map((field) => (
            <div key={field} className={`calc-advice__item${result[field].status === 'pending' ? ' is-pending' : ''}`}>
              <p className="calc-advice__label">
                {result[field].label}
                {result[field].status === 'pending' ? <span className="calc-badge">قيد الاعتماد</span> : null}
              </p>
              <p className="calc-advice__text">{result[field].text}</p>
            </div>
          ))}
        </div>
      ) : null}
    </ToolCard>
  );
}

export function EntityComparisonTool({ tool }) {
  const { columns = [], rows = [] } = tool.config ?? {};
  return (
    <ToolCard tool={tool}>
      <div className="calc-table-wrap" tabIndex={0} role="region" aria-label={tool.title}>
        <table className="calc-table">
          <thead>
            <tr>
              <th scope="col">{tool.texts.criterionHeader}</th>
              {columns.map((column) => (
                <th key={column} scope="col">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <th scope="row">{row.criterion}</th>
                {row.values.map((value, index) => (
                  <td key={index}>{value}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </ToolCard>
  );
}

export function TaxCalendarTool({ tool }) {
  const entries = tool.config?.entries ?? [];
  return (
    <ToolCard tool={tool}>
      <div className="calc-table-wrap" tabIndex={0} role="region" aria-label={tool.title}>
        <table className="calc-table">
          <thead>
            <tr>
              <th scope="col">{tool.texts.obligationHeader}</th>
              <th scope="col">{tool.texts.deadlineHeader}</th>
              <th scope="col">{tool.texts.detailsHeader}</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => (
              <tr key={entry.id}>
                <th scope="row">{entry.obligation}</th>
                <td className="calc-table__deadline">{entry.deadline}</td>
                <td>{entry.details}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </ToolCard>
  );
}

const BY_KIND = {
  simplified_tax: SimplifiedTaxTool,
  withholding_tax: WithholdingTaxTool,
  vat: VatTool,
  situation: SituationTool,
  advisor: AdvisorTool,
  entity_comparison: EntityComparisonTool,
  tax_calendar: TaxCalendarTool,
};

/** The component of a tool's kind (null for a kind this version does not know). */
export function CalculatorTool({ tool }) {
  const Component = BY_KIND[tool.kind];
  return Component ? <Component tool={tool} /> : null;
}
