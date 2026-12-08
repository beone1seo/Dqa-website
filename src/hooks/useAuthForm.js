import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { applyApiError } from '../utils/form-errors.js';

/**
 * Shared behavior of the auth forms on top of React Hook Form + Zod:
 *  - a field is validated when the user leaves it (blur), then re-validated on every change while
 *    it is being corrected (RHF "onTouched"); submit validates everything as the final check,
 *  - `dependents` re-validates related fields already touched (e.g. password -> confirmation),
 *  - API errors land on their fields or as the form-level message,
 *  - `invalidMessage` (optional) is shown as the form-level message when client validation fails.
 *
 * `field(name)` returns the props of a TextField / PasswordInput: registration, error and the
 * disabled state while submitting.
 */
export function useAuthForm({ schema, defaultValues, apiFields, onValid, invalidMessage, dependents = {} }) {
  const form = useForm({ resolver: zodResolver(schema), defaultValues, mode: 'onTouched', reValidateMode: 'onChange' });
  const {
    register,
    handleSubmit,
    setError,
    trigger,
    formState: { errors, isSubmitting, touchedFields },
  } = form;

  const submit = handleSubmit(
    async (values) => {
      try {
        await onValid(values);
      } catch (error) {
        applyApiError(error, apiFields, setError);
      }
    },
    invalidMessage ? () => setError('root.server', { type: 'validation', message: invalidMessage }) : undefined,
  );

  const field = (name) => {
    const { onChange, ...registration } = register(name);
    return {
      ...registration,
      onChange: async (event) => {
        await onChange(event);
        const touched = (dependents[name] ?? []).filter((dependent) => touchedFields[dependent]);
        if (touched.length) await trigger(touched);
      },
      error: errors[name]?.message,
      disabled: isSubmitting,
    };
  };

  return {
    form,
    field,
    submit,
    submitting: isSubmitting,
    formError: errors.root?.server?.message ?? null,
    formErrorCode: errors.root?.server?.type ?? null,
  };
}
