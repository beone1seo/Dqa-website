import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { applyApiError } from '../utils/form-errors.js';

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
