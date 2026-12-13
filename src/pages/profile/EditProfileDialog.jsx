import { FormAlert } from '../../components/shared/AuthBits.jsx';
import { PhoneInput, TextField } from '../../components/ui/index.js';
import { useAuthForm } from '../../hooks/useAuthForm.js';
import { localPhone, personalDataSchema } from '../../utils/profile-schemas.js';
import { normalizeName } from '../../utils/validation.js';
import { Modal } from '../documents/DocumentsBits.jsx';

const TITLE_ID = 'edit-profile-title';
const FIELDS = ['firstName', 'secondName', 'thirdName', 'phone'];

/** Mounted only while the dialog is open, so it always starts from the current values. */
function EditProfileForm({ user, onSave, onClose }) {
  const { field, submit, submitting, formError } = useAuthForm({
    schema: personalDataSchema,
    defaultValues: { firstName: user.firstName, secondName: user.secondName, thirdName: user.thirdName, phone: localPhone(user.phone) },
    apiFields: FIELDS,
    onValid: async (values) => {
      await onSave({
        firstName: normalizeName(values.firstName),
        secondName: normalizeName(values.secondName),
        thirdName: normalizeName(values.thirdName),
        phone: values.phone.trim(),
      });
      onClose();
    },
  });

  return (
    <form className="auth-form" onSubmit={submit} noValidate>
      <h2 id={TITLE_ID} className="mydocs-modal__title">
        تعديل البيانات الشخصية
      </h2>
      <div className="name-row">
        <TextField label="الاسم الأول" autoComplete="given-name" {...field('firstName')} />
        <TextField label="الاسم الثاني" autoComplete="additional-name" {...field('secondName')} />
        <TextField label="الاسم الثالث" autoComplete="family-name" {...field('thirdName')} />
      </div>
      <PhoneInput label="رقم الهاتف" placeholder="01X XXXX XXXX" {...field('phone')} />
      <TextField label="البريد الإلكتروني" icon="mail" type="email" valueDir="ltr" value={user.email} readOnly disabled>
        <p className="profile-hint">البريد الإلكتروني مؤكد ومرتبط بتسجيل الدخول واستعادة الحساب، ولا يمكن تعديله من هنا.</p>
      </TextField>
      <FormAlert message={formError} />
      <div className="profile-dialog__actions">
        <button type="submit" className="mydocs-btn mydocs-btn--primary mydocs-btn--lg" disabled={submitting} aria-busy={submitting || undefined}>
          {submitting ? <span className="dqa-spinner" aria-hidden="true" /> : null}
          <span>حفظ التعديلات</span>
        </button>
        <button type="button" className="mydocs-btn mydocs-btn--lg profile-btn--soft" disabled={submitting} onClick={onClose}>
          إلغاء
        </button>
      </div>
    </form>
  );
}

/** "تعديل البيانات الشخصية" (design dqa_web_profile_*, edit modal). */
export function EditProfileDialog({ open, user, onSave, onClose }) {
  return (
    <Modal open={open} onClose={onClose} labelledBy={TITLE_ID}>
      <EditProfileForm user={user} onSave={onSave} onClose={onClose} />
    </Modal>
  );
}
