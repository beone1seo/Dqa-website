# DQA input standard: Website

Every piece of user input on the website goes through the components in `src/components/ui`.
This applies to every page and feature, now and in the future. Feature code must not render raw
`<input>`, `<textarea>` or `<select>` elements. ESLint enforces this outside `src/components/ui`
with `no-restricted-syntax`. If there is a real technical reason to break the rule, explain it in a
comment and disable the rule on that line only.

## States (one place: `src/styles/inputs.css`)

| State    | Look                                                            |
| -------- | --------------------------------------------------------------- |
| normal   | light border (`--input-border`), muted background                |
| hover    | border `--color-field-border`                                    |
| focused  | **orange border** `--input-border-focus` (= `--color-accent`) + soft orange ring |
| error    | red border `--color-danger`. **Error wins over focus**: a field with an error stays red while you correct it, so the problem stays visible. |
| disabled | muted background, 70% opacity, no hover or focus styling         |

OTP boxes follow the same rules: the active box is orange and an error makes every box red.

Do not restyle inputs in feature CSS. To change a state for the whole site, edit the
`--input-*` variables in `inputs.css`.

## Components

| Component       | Use for                          | Notes |
| --------------- | -------------------------------- | ----- |
| `TextField`     | text, email, numbers, any single-line input | Base component; all the others wrap it. |
| `PasswordInput` | passwords                        | Eye toggle, LTR value, no autocorrect. `autoComplete`: `current-password` or `new-password`. |
| `PhoneInput`    | phone numbers                    | `type="tel"`, tel keyboard, LTR value aligned left, `call` icon. |
| `SearchInput`   | search boxes                     | `type="search"`, `search` icon, `role="searchbox"`. Pass `aria-label` when there is no `label`. |
| `TextArea`      | multi-line text                  | `rows` (default 4), vertical resize. |
| `Checkbox`      | yes/no choices (e.g. consent)    | Works with `register`; the label (`children`) may contain links, which do not toggle the box. Same error / focus states. |
| `SelectField`   | a choice from a short fixed list | Native `<select>` with the field styles; `options: [{ value, label }]`; works with `register`. |
| `FileDropInput` | choosing one file                | Click or drop; controlled through `onSelect(file)` (connect with `useController`); `title`, `hint`, `accept`. The caller draws the selected-file card. |
| `OtpInput`      | one-time codes                   | Controlled: `value`, `onChange(digits)`, `onComplete`, `length` (default 6), `error`, `disabled`, `autoFocus`. Arabic-Indic digits are converted to 0-9. |

Import them from `src/components/ui` (there is an `index.js`) or from their own files.

### Admin Dashboard

The Dashboard keeps its own compact field style (`adm-input` in `styles/admin.css`), so it does not
use `TextField`. Its controls still live in `src/components/ui`: `AdminFields.jsx` exports
`AdminInput`, `AdminTextArea`, `AdminSelect`, `AdminSwitchInput` and `AdminFileInput` (props:
`size` 'md' | 'sm', `invalid`, `className`; everything else, `ref` included, goes to the element).
Dashboard pages use them directly, or through `TextInput` / `SelectInput` / `Switch` from
`pages/admin/components/AdminUi.jsx`, which add the label, hint and error.

### Common `TextField` props (all wrappers accept them)

- `label`: visible label, linked to the input.
- `icon`: Material Symbols name shown at the start, in orange.
- `error`: Arabic error message. Sets `aria-invalid` and `aria-describedby`.
- `disabled`
- `valueDir`: `'rtl'` (default) or `'ltr'` for Latin values (email, phone, codes).
- `valueAlign`: `'right'` (default) or `'left'`.
- `multiline`: renders a `<textarea>` (prefer `TextArea`).
- `endAccessory`: element at the end of the field (e.g. a button).
- `children`: content between the field and the error (e.g. the password strength card).
- Every other prop (`type`, `placeholder`, `autoComplete`, `inputMode`, `name`, `onChange`,
  `onBlur`, `value`, ...) goes to the underlying `<input>` / `<textarea>`. `ref` is forwarded.

## Forms: React Hook Form

- **Compatible inputs** (`TextField` and all its wrappers) are connected with `register`. They
  forward `ref`, `name`, `onChange` and `onBlur`. The auth forms do this through `useAuthForm`:

  ```jsx
  const { field, submit, submitting, formError } = useAuthForm({ schema, defaultValues, apiFields, onValid });
  <TextField label="البريد الإلكتروني" type="email" valueDir="ltr" {...field('email')} />
  ```

  `field(name)` spreads `register(name)` and adds `error` (from `formState.errors`) and
  `disabled` (from `formState.isSubmitting`). New forms should reuse `useAuthForm`, or build a hook
  on the same pattern.
- **Custom inputs** that have no native `onChange(event)` (e.g. `OtpInput`, chips) use
  `Controller` / `useController`. Call `field.onChange(value)` and `field.onBlur()`, and read the
  error from `fieldState.error`.
- Validation runs **on blur**, then on every change while the user corrects the field
  (`mode: 'onTouched'`, `reValidateMode: 'onChange'`). Submit validates everything again. For
  cross-field rules, list them in `dependents` (e.g. `{ password: ['confirmPassword'] }`) so the
  confirmation is re-checked once it has been touched.
- Never copy values, errors or the submitting flag into `useState`: read them from React Hook
  Form (`formState`, `useWatch` only when the UI needs a live value).
- **Inputs outside a form** (e.g. a search box) are plain controlled components: `value` plus
  `onChange`, with the state owned by whoever needs it. Do not duplicate it.
