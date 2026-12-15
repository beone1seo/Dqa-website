import { useCallback, useEffect, useId, useRef, useState } from 'react';

import { adminApi } from '../../api/admin/index.js';
import { Icon } from '../../design-system/Icon.jsx';
import { useAdminAccess } from '../../features/admin-access/admin-access-store.js';
import { AdminLayout } from '../../layouts/AdminLayout.jsx';
import { PermissionMatrix, PermissionSummary } from './components/PermissionMatrix.jsx';
import { Button, CardsSkeleton, Chip, Dialog, EmptyState, ErrorState, SelectInput, TextInput } from './components/AdminUi.jsx';
import { apiFieldErrors, formatDate } from './components/admin-format.js';
import { useToast } from './components/use-toast.jsx';

const STATUS = { active: { label: 'نشط', tone: 'success' }, inactive: { label: 'موقوف', tone: 'muted' } };
const INVITATION_STATUS = {
  pending: { label: 'بانتظار الرد', tone: 'orange' },
  accepted: { label: 'مقبولة', tone: 'success' },
  rejected: { label: 'مرفوضة', tone: 'danger' },
  revoked: { label: 'ملغاة', tone: 'muted' },
  expired: { label: 'منتهية', tone: 'muted' },
};

/** Loads `fetcher()` and reloads it on demand (the previous data stays visible while reloading). */
function useResource(fetcher) {
  const [key, setKey] = useState(0);
  const [state, setState] = useState({ status: 'loading', data: null, error: null });
  useEffect(() => {
    let active = true;
    fetcher()
      .then((data) => active && setState({ status: 'success', data, error: null }))
      .catch((error) => active && setState((s) => ({ status: 'error', data: s.data, error })));
    return () => {
      active = false;
    };
  }, [fetcher, key]);
  return [state, useCallback(() => setKey((k) => k + 1), [])];
}

const emptyAccess = { mode: 'custom', roleId: '', permissions: {} };
const accessBody = (access) => (access.mode === 'role' ? { roleId: access.roleId || null } : { permissions: access.permissions });

/** Role or custom permissions (what an invitation or an administrator gets). */
function AccessEditor({ catalog, roles, value, onChange, limit, errors }) {
  return (
    <div className="adm-stack">
      <SelectInput label="نوع الصلاحيات" value={value.mode} onChange={(event) => onChange({ ...value, mode: event.target.value })}>
        <option value="custom">صلاحيات مخصصة لهذا المسؤول</option>
        <option value="role" disabled={!roles.length}>
          دور محفوظ{roles.length ? '' : ' (لا توجد أدوار بعد)'}
        </option>
      </SelectInput>
      {value.mode === 'role' ? (
        <>
          <SelectInput label="الدور" value={value.roleId} error={errors?.roleId} onChange={(event) => onChange({ ...value, roleId: event.target.value })}>
            <option value="">اختر دوراً…</option>
            {roles.map((role) => (
              <option key={role.id} value={role.id}>
                {role.name}
              </option>
            ))}
          </SelectInput>
          {value.roleId ? <PermissionMatrix catalog={catalog} value={roles.find((role) => role.id === value.roleId)?.permissions ?? {}} readOnly /> : null}
        </>
      ) : (
        <>
          {errors?.permissions ? <p className="adm-alert">{errors.permissions}</p> : null}
          <PermissionMatrix catalog={catalog} value={value.permissions} onChange={(permissions) => onChange({ ...value, permissions })} limit={limit} />
        </>
      )}
    </div>
  );
}

const MIN_QUERY = 2;

/** Why an account found by the search can't be invited (null: it can). Same rules as the server. */
function blockedReason(item) {
  if (item.self) return 'هذا حسابك';
  if (item.membership === 'inactive') return 'مسؤول موقوف (أعد تفعيله من القائمة)';
  if (item.membership) return 'مسؤول بالفعل';
  if (item.pendingInvitation) return 'لديه دعوة معلقة';
  if (!item.account.verified) return 'لم يؤكد بريده الإلكتروني';
  return null;
}

/**
 * Invite an existing account: search registered emails by any part of the address (on the
 * server, never a download of every email), pick one result, choose its access, send. The search
 * field only changes when typed in or when its own clear button is clicked.
 */
function InviteDialog({ open, onClose, catalog, roles, limit, onInvited }) {
  const [query, setQuery] = useState('');
  const [queryError, setQueryError] = useState(null);
  const [search, setSearch] = useState({ status: 'idle', accounts: [], hasMore: false, error: null, query: '' });
  const [selected, setSelected] = useState(null);
  const [access, setAccess] = useState(emptyAccess);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const inputRef = useRef(null);
  const searchSeq = useRef(0);
  const inputId = useId();
  const resultsId = useId();

  const reset = () => {
    searchSeq.current += 1;
    setQuery('');
    setQueryError(null);
    setSearch({ status: 'idle', accounts: [], hasMore: false, error: null, query: '' });
    setSelected(null);
    setAccess(emptyAccess);
    setError(null);
  };

  const close = () => {
    if (busy) return;
    reset();
    onClose();
  };

  const runSearch = async () => {
    const term = query.trim();
    if (term.length < MIN_QUERY) {
      setQueryError(`اكتب ${MIN_QUERY.toLocaleString('ar-EG')} أحرف على الأقل من البريد الإلكتروني`);
      return;
    }
    if (/\s/.test(term)) {
      setQueryError('البريد الإلكتروني لا يحتوي على مسافات');
      return;
    }
    setQueryError(null);
    setError(null);
    setSelected(null);
    const seq = ++searchSeq.current;
    setSearch((s) => ({ ...s, status: 'loading', error: null, query: term }));
    try {
      const result = await adminApi.searchAccounts(term);
      if (seq !== searchSeq.current) return;
      setSearch({ status: 'success', accounts: result.accounts ?? [], hasMore: Boolean(result.hasMore), error: null, query: term });
    } catch (err) {
      if (seq !== searchSeq.current) return;
      setSearch({ status: 'error', accounts: [], hasMore: false, error: err, query: term });
    }
  };

  const clearQuery = () => {
    searchSeq.current += 1;
    setQuery('');
    setQueryError(null);
    setSearch({ status: 'idle', accounts: [], hasMore: false, error: null, query: '' });
    setSelected(null);
    setError(null);
    inputRef.current?.focus();
  };

  const send = async () => {
    if (!selected) return;
    setBusy(true);
    setError(null);
    try {
      await adminApi.invite({ email: selected.account.email, ...accessBody(access) });
      setBusy(false);
      onInvited();
      reset();
      onClose();
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  };

  const errors = apiFieldErrors(error);
  const searching = search.status === 'loading';
  return (
    <Dialog
      open={open}
      title="دعوة مسؤول"
      description="ابحث بجزء من البريد الإلكتروني لحساب مسجل في دقة. لن يحصل المدعو على أي صلاحية قبل قبول الدعوة من حسابه."
      onClose={close}
      busy={busy}
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={close} disabled={busy}>
            إلغاء
          </Button>
          <Button icon="send" onClick={send} busy={busy} disabled={!selected}>
            إرسال الدعوة
          </Button>
        </>
      }>
      <div className="adm-stack">
        <form
          className="adm-row adm-row--end adm-account-search"
          role="search"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            void runSearch();
          }}>
          <div className={`adm-field${queryError ? ' has-error' : ''}`}>
            <div className="adm-account-search__box">
              <TextInput
                label="البريد الإلكتروني للحساب"
                ref={inputRef}
                id={inputId}
                type="text"
                inputMode="email"
                dir="ltr"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={254}
                placeholder="مثال: ahm"
                value={query}
                aria-invalid={Boolean(queryError)}
                aria-describedby={`${inputId}-note`}
                aria-controls={resultsId}
                data-autofocus
                onChange={(event) => setQuery(event.target.value)}
              />
              {query ? (
                <button type="button" className="adm-account-search__clear" aria-label="مسح البحث" title="مسح البحث" onClick={clearQuery}>
                  <Icon name="close" size={18} />
                </button>
              ) : null}
            </div>
            {queryError ? (
              <p id={`${inputId}-note`} className="adm-field__error" role="alert">
                {queryError}
              </p>
            ) : (
              <p id={`${inputId}-note`} className="adm-field__hint">
                يبحث في أي جزء من العنوان، مثل «ahm» أو «@gmail».
              </p>
            )}
          </div>
          <Button type="submit" variant="secondary" icon="person_search" busy={searching} disabled={busy}>
            بحث
          </Button>
        </form>

        <div id={resultsId} aria-live="polite" aria-busy={searching || undefined}>
          {searching ? (
            <div className="adm-account-search__status">
              <span className="adm-spinner adm-spinner--sm" aria-hidden="true" />
              جارٍ البحث…
            </div>
          ) : null}
          {search.status === 'error' ? <ErrorState error={search.error} onRetry={() => void runSearch()} /> : null}
          {search.status === 'success' && search.accounts.length === 0 ? (
            <EmptyState icon="person_search" title="لا توجد حسابات مطابقة" text={`لا يوجد حساب مسجل يحتوي بريده على «${search.query}».`} />
          ) : null}
          {search.status === 'success' && search.accounts.length > 0 ? (
            <div className="adm-stack adm-stack--sm">
              <ul className="adm-account-results" role="radiogroup" aria-label="نتائج البحث">
                {search.accounts.map((item) => {
                  const reason = blockedReason(item);
                  const isSelected = selected?.account.id === item.account.id;
                  return (
                    <li key={item.account.id}>
                      <button
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        aria-disabled={Boolean(reason) || undefined}
                        className={`adm-account-results__item${isSelected ? ' is-selected' : ''}${reason ? ' is-blocked' : ''}`}
                        onClick={() => {
                          if (reason || busy) return;
                          setSelected(item);
                          setError(null);
                        }}>
                        <Icon name={isSelected ? 'radio_button_checked' : 'radio_button_unchecked'} size={20} />
                        <span className="adm-account-results__text">
                          <strong>{item.account.name || item.account.email}</strong>
                          <span className="adm-muted" dir="ltr">
                            {item.account.email}
                          </span>
                        </span>
                        {reason ? <Chip tone={item.pendingInvitation && !item.membership ? 'orange' : 'muted'}>{reason}</Chip> : null}
                      </button>
                    </li>
                  );
                })}
              </ul>
              {search.hasMore ? <p className="adm-field__hint">تظهر أول {search.accounts.length.toLocaleString('ar-EG')} نتيجة فقط، اكتب جزءاً أطول لتضييق البحث.</p> : null}
            </div>
          ) : null}
        </div>

        {error && !Object.keys(errors).length ? <p className="adm-alert">{error.message}</p> : null}
        {errors.email ? <p className="adm-alert">{errors.email}</p> : null}
        {selected ? (
          <>
            <p className="adm-muted">
              دعوة <strong>{selected.account.name || selected.account.email}</strong> (<span dir="ltr">{selected.account.email}</span>) بالصلاحيات التالية:
            </p>
            <AccessEditor catalog={catalog} roles={roles} value={access} onChange={setAccess} limit={limit} errors={errors} />
          </>
        ) : null}
      </div>
    </Dialog>
  );
}

function EditAccessDialog({ admin, onClose, catalog, roles, limit, viewerIsOwner, onSaved }) {
  const [access, setAccess] = useState(() =>
    admin.role ? { mode: 'role', roleId: admin.role.id, permissions: {} } : { mode: 'custom', roleId: '', permissions: admin.isOwner ? {} : admin.permissions },
  );
  const [owner, setOwner] = useState(admin.isOwner);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      const body = owner ? { isOwner: true } : { ...(admin.isOwner && { isOwner: false }), ...accessBody(access) };
      await adminApi.updateAdmin(admin.id, body);
      setBusy(false);
      onSaved();
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  };

  return (
    <Dialog
      open
      title={`صلاحيات ${admin.name || admin.email}`}
      description={admin.email}
      onClose={() => !busy && onClose()}
      busy={busy}
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            إلغاء
          </Button>
          <Button icon="save" onClick={save} busy={busy}>
            حفظ
          </Button>
        </>
      }>
      <div className="adm-stack">
        {error ? <p className="adm-alert">{error.message}</p> : null}
        {viewerIsOwner ? (
          <SelectInput label="نوع المسؤول" value={owner ? 'owner' : 'delegated'} onChange={(event) => setOwner(event.target.value === 'owner')}>
            <option value="delegated">مسؤول بصلاحيات محددة</option>
            <option value="owner">مسؤول رئيسي (كل الصلاحيات وإدارة المسؤولين)</option>
          </SelectInput>
        ) : null}
        {owner ? (
          <p className="adm-muted">المسؤول الرئيسي يملك كل الصلاحيات ولا يمكن للمسؤولين الآخرين تعديله.</p>
        ) : (
          <AccessEditor catalog={catalog} roles={roles} value={access} onChange={setAccess} limit={limit} errors={apiFieldErrors(error)} />
        )}
      </div>
    </Dialog>
  );
}

function RoleDialog({ role, onClose, catalog, onSaved }) {
  const [name, setName] = useState(role?.name ?? '');
  const [description, setDescription] = useState(role?.description ?? '');
  const [permissions, setPermissions] = useState(role?.permissions ?? {});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const errors = apiFieldErrors(error);

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      const body = { name: name.trim(), description: description.trim(), permissions };
      if (role) await adminApi.updateRole(role.id, body);
      else await adminApi.createRole(body);
      setBusy(false);
      onSaved();
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  };

  return (
    <Dialog
      open
      title={role ? 'تعديل الدور' : 'دور جديد'}
      description="تغيير صلاحيات الدور يطبق فوراً على كل المسؤولين الذين يحملونه."
      onClose={() => !busy && onClose()}
      busy={busy}
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            إلغاء
          </Button>
          <Button icon="save" onClick={save} busy={busy} disabled={!name.trim()}>
            حفظ الدور
          </Button>
        </>
      }>
      <div className="adm-stack">
        {error && !Object.keys(errors).length ? <p className="adm-alert">{error.message}</p> : null}
        <TextInput label="اسم الدور" required value={name} error={errors.name} onChange={(event) => setName(event.target.value)} />
        <TextInput label="الوصف (اختياري)" multiline rows={2} value={description} error={errors.description} onChange={(event) => setDescription(event.target.value)} />
        {errors.permissions ? <p className="adm-alert">{errors.permissions}</p> : null}
        <PermissionMatrix catalog={catalog} value={permissions} onChange={setPermissions} />
      </div>
    </Dialog>
  );
}

/** Confirmation of a sensitive action (deactivate, remove, revoke, delete a role). */
function ConfirmDialog({ confirm, onClose }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  if (!confirm) return null;
  const run = async () => {
    setBusy(true);
    setError(null);
    try {
      await confirm.run();
      setBusy(false);
      onClose(true);
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  };
  return (
    <Dialog
      open
      title={confirm.title}
      description={confirm.text}
      onClose={() => !busy && onClose(false)}
      busy={busy}
      footer={
        <>
          <Button variant="ghost" onClick={() => onClose(false)} disabled={busy}>
            تراجع
          </Button>
          <Button variant="danger" onClick={run} busy={busy}>
            {confirm.label}
          </Button>
        </>
      }>
      {error ? <p className="adm-alert">{error.message}</p> : <p className="adm-muted">يُسجَّل هذا الإجراء في Logs.</p>}
    </Dialog>
  );
}

const TABS = [
  { id: 'admins', label: 'المسؤولون', icon: 'admin_panel_settings' },
  { id: 'invitations', label: 'الدعوات', icon: 'mail' },
  { id: 'roles', label: 'الأدوار', icon: 'badge' },
];

/**
 * "إدارة المسؤولين والصلاحيات": administrators (status, role or custom permissions), invitations
 * of existing accounts, and roles. Every action is authorized again by the backend (owners are
 * protected, nobody changes their own access, delegation never exceeds one's own permissions).
 */
export default function AdminAdminsPage() {
  const { access, can } = useAdminAccess();
  const toast = useToast();
  const [tab, setTab] = useState('admins');
  const [invitationStatus, setInvitationStatus] = useState('pending');
  const [inviteOpen, setInviteOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [roleEditing, setRoleEditing] = useState(undefined);
  const [confirm, setConfirm] = useState(null);

  const [admins, reloadAdmins] = useResource(useCallback(() => adminApi.admins(), []));
  const [roles, reloadRoles] = useResource(useCallback(() => adminApi.roles(), []));
  const [invitations, reloadInvitations] = useResource(useCallback(() => adminApi.invitations(invitationStatus), [invitationStatus]));

  const catalog = access?.catalog;
  const isOwner = Boolean(access?.isOwner);
  const limit = isOwner ? null : (access?.permissions ?? {});
  const roleList = roles.data?.roles ?? [];
  const reloadAll = () => {
    reloadAdmins();
    reloadRoles();
    reloadInvitations();
  };

  const canManage = (admin, action) => !admin.isSelf && (isOwner || (!admin.isOwner && can('admins', action)));

  const ask = (title, text, label, run, success) =>
    setConfirm({
      title,
      text,
      label,
      run: async () => {
        await run();
        toast.success(success);
        reloadAll();
      },
    });

  return (
    <AdminLayout
      title="إدارة المسؤولين والصلاحيات"
      subtitle="دعوة حسابات مسجلة كمسؤولين، وتحديد الصفحات والإجراءات المسموح بها لكل مسؤول"
      actions={
        can('admins', 'create') && catalog ? (
          <Button icon="person_add" onClick={() => setInviteOpen(true)}>
            دعوة مسؤول
          </Button>
        ) : null
      }>
      <div className="adm-stack">
        <div className="adm-tabs" role="tablist" aria-label="أقسام إدارة المسؤولين">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`admins-tab-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls={`admins-panel-${t.id}`}
              className={`adm-tabs__tab${tab === t.id ? ' is-active' : ''}`}
              onClick={() => setTab(t.id)}>
              <Icon name={t.icon} size={18} />
              {t.label}
            </button>
          ))}
        </div>

        <div role="tabpanel" id={`admins-panel-${tab}`} aria-labelledby={`admins-tab-${tab}`}>
          {!catalog ? <CardsSkeleton count={2} /> : null}

          {catalog && tab === 'admins' ? (
            <>
              {admins.status === 'loading' && !admins.data ? <CardsSkeleton count={3} label="جارٍ تحميل المسؤولين" /> : null}
              {admins.status === 'error' && !admins.data ? <ErrorState error={admins.error} onRetry={reloadAdmins} /> : null}
              {admins.data ? (
                <div className="adm-card adm-card--flush">
                  <div className="adm-table-wrap">
                    <table className="adm-table adm-table--cards adm-table--static">
                      <thead>
                        <tr>
                          <th scope="col">المسؤول</th>
                          <th scope="col">الحالة</th>
                          <th scope="col">الصلاحيات</th>
                          <th scope="col">آخر دخول</th>
                          <th scope="col">
                            <span className="adm-sr-only">إجراءات</span>
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {admins.data.admins.map((admin) => (
                          <tr key={admin.id}>
                            <td>
                              <span className="adm-table__name">
                                {admin.name || admin.email}
                                {admin.isSelf ? <Chip tone="neutral">أنت</Chip> : null}
                              </span>
                              <span className="adm-muted adm-table__ltr" dir="ltr">
                                {admin.email}
                              </span>
                            </td>
                            <td data-label="الحالة">
                              <Chip tone={STATUS[admin.status]?.tone}>{STATUS[admin.status]?.label ?? admin.status}</Chip>
                            </td>
                            <td data-label="الصلاحيات">
                              {admin.isOwner ? (
                                <Chip tone="navy" icon="shield">
                                  مسؤول رئيسي
                                </Chip>
                              ) : admin.role ? (
                                <Chip tone="orange" icon="badge">
                                  {admin.role.name}
                                </Chip>
                              ) : (
                                <PermissionSummary catalog={catalog} value={admin.permissions} />
                              )}
                            </td>
                            <td data-label="آخر دخول">{formatDate(admin.lastLoginAt, true)}</td>
                            <td>
                              <div className="adm-row adm-row--wrap">
                                {canManage(admin, 'edit') ? (
                                  <Button variant="ghost" icon="tune" onClick={() => setEditing(admin)}>
                                    الصلاحيات
                                  </Button>
                                ) : null}
                                {canManage(admin, 'edit') && admin.status === 'active' ? (
                                  <Button
                                    variant="ghost"
                                    icon="pause_circle"
                                    onClick={() =>
                                      ask('إيقاف المسؤول', `سيفقد ${admin.email} الوصول إلى لوحة التحكم فوراً حتى إعادة تفعيله.`, 'إيقاف', () => adminApi.deactivateAdmin(admin.id), 'تم إيقاف المسؤول')
                                    }>
                                    إيقاف
                                  </Button>
                                ) : null}
                                {canManage(admin, 'edit') && admin.status === 'inactive' ? (
                                  <Button variant="ghost" icon="play_circle" onClick={() => ask('تفعيل المسؤول', `سيستعيد ${admin.email} صلاحياته السابقة.`, 'تفعيل', () => adminApi.activateAdmin(admin.id), 'تم تفعيل المسؤول')}>
                                    تفعيل
                                  </Button>
                                ) : null}
                                {canManage(admin, 'delete') ? (
                                  <Button
                                    variant="ghost"
                                    icon="person_off"
                                    onClick={() =>
                                      ask(
                                        'إزالة صلاحية الوصول',
                                        `يبقى حساب ${admin.email} كما هو، لكنه يفقد الوصول إلى لوحة التحكم. يمكن دعوته مرة أخرى لاحقاً.`,
                                        'إزالة',
                                        () => adminApi.removeAdmin(admin.id),
                                        'تمت إزالة صلاحية الوصول',
                                      )
                                    }>
                                    إزالة
                                  </Button>
                                ) : null}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : null}
            </>
          ) : null}

          {catalog && tab === 'invitations' ? (
            <div className="adm-stack">
              <div className="adm-segmented" role="group" aria-label="حالة الدعوات">
                {[['pending', 'بانتظار الرد'], ['all', 'الكل'], ['accepted', 'مقبولة'], ['rejected', 'مرفوضة'], ['revoked', 'ملغاة'], ['expired', 'منتهية']].map(([value, label]) => (
                  <button key={value} type="button" className={`adm-segmented__item${invitationStatus === value ? ' is-active' : ''}`} aria-pressed={invitationStatus === value} onClick={() => setInvitationStatus(value)}>
                    {label}
                  </button>
                ))}
              </div>
              {invitations.status === 'loading' && !invitations.data ? <CardsSkeleton count={2} label="جارٍ تحميل الدعوات" /> : null}
              {invitations.status === 'error' && !invitations.data ? <ErrorState error={invitations.error} onRetry={reloadInvitations} /> : null}
              {invitations.data && invitations.data.invitations.length === 0 ? <EmptyState icon="mail" title="لا توجد دعوات" /> : null}
              {invitations.data?.invitations.map((invitation) => (
                <article key={invitation.id} className="adm-card adm-stack">
                  <div className="adm-row adm-row--wrap">
                    <strong>{invitation.name || invitation.email}</strong>
                    <span className="adm-muted" dir="ltr">
                      {invitation.email}
                    </span>
                    <Chip tone={INVITATION_STATUS[invitation.status]?.tone}>{INVITATION_STATUS[invitation.status]?.label ?? invitation.status}</Chip>
                  </div>
                  <div className="adm-row adm-row--wrap adm-muted">
                    {invitation.role ? <Chip tone="orange" icon="badge">{invitation.role.name}</Chip> : <PermissionSummary catalog={catalog} value={invitation.permissions} />}
                  </div>
                  <p className="adm-muted">
                    دعوة من {invitation.invitedBy || '—'} • {formatDate(invitation.createdAt, true)} • تنتهي {formatDate(invitation.expiresAt, true)}
                  </p>
                  {invitation.status === 'pending' && can('admins', 'delete') ? (
                    <div>
                      <Button
                        variant="ghost"
                        icon="cancel"
                        onClick={() => ask('إلغاء الدعوة', `لن يتمكن ${invitation.email} من قبول هذه الدعوة بعد إلغائها.`, 'إلغاء الدعوة', () => adminApi.revokeInvitation(invitation.id), 'تم إلغاء الدعوة')}>
                        إلغاء الدعوة
                      </Button>
                    </div>
                  ) : null}
                </article>
              ))}
            </div>
          ) : null}

          {catalog && tab === 'roles' ? (
            <div className="adm-stack">
              {isOwner ? (
                <div>
                  <Button variant="secondary" icon="add" onClick={() => setRoleEditing(null)}>
                    دور جديد
                  </Button>
                </div>
              ) : (
                <p className="adm-muted">إنشاء الأدوار وتعديلها متاح للمسؤول الرئيسي فقط.</p>
              )}
              {roles.status === 'loading' && !roles.data ? <CardsSkeleton count={2} label="جارٍ تحميل الأدوار" /> : null}
              {roles.status === 'error' && !roles.data ? <ErrorState error={roles.error} onRetry={reloadRoles} /> : null}
              {roles.data && roleList.length === 0 ? <EmptyState icon="badge" title="لا توجد أدوار بعد" text="الأدوار تجمع صلاحيات تمنحها لعدة مسؤولين مرة واحدة." /> : null}
              {roleList.map((role) => (
                <article key={role.id} className="adm-card adm-stack">
                  <div className="adm-row adm-row--wrap">
                    <strong>{role.name}</strong>
                    <Chip tone="neutral">{role.usage.admins.toLocaleString('ar-EG')} مسؤول</Chip>
                    {role.usage.invitations ? <Chip tone="orange">{role.usage.invitations.toLocaleString('ar-EG')} دعوة معلقة</Chip> : null}
                  </div>
                  {role.description ? <p className="adm-muted">{role.description}</p> : null}
                  <PermissionSummary catalog={catalog} value={role.permissions} />
                  {isOwner ? (
                    <div className="adm-row">
                      <Button variant="ghost" icon="edit" onClick={() => setRoleEditing(role)}>
                        تعديل
                      </Button>
                      <Button variant="ghost" icon="delete" onClick={() => ask('حذف الدور', `حذف الدور "${role.name}" نهائياً.`, 'حذف', () => adminApi.deleteRole(role.id), 'تم حذف الدور')}>
                        حذف
                      </Button>
                    </div>
                  ) : null}
                </article>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      {catalog ? (
        <InviteDialog
          open={inviteOpen}
          onClose={() => setInviteOpen(false)}
          catalog={catalog}
          roles={roleList}
          limit={limit}
          onInvited={() => {
            toast.success('تم إرسال الدعوة، ستظهر للمدعو في إشعاراته');
            reloadInvitations();
          }}
        />
      ) : null}
      {editing && catalog ? (
        <EditAccessDialog
          admin={editing}
          onClose={() => setEditing(null)}
          catalog={catalog}
          roles={roleList}
          limit={limit}
          viewerIsOwner={isOwner}
          onSaved={() => {
            setEditing(null);
            toast.success('تم تحديث صلاحيات المسؤول');
            reloadAdmins();
          }}
        />
      ) : null}
      {roleEditing !== undefined && catalog ? (
        <RoleDialog
          role={roleEditing}
          onClose={() => setRoleEditing(undefined)}
          catalog={catalog}
          onSaved={() => {
            setRoleEditing(undefined);
            toast.success('تم حفظ الدور');
            reloadAll();
          }}
        />
      ) : null}
      <ConfirmDialog confirm={confirm} onClose={() => setConfirm(null)} />
      {toast.element}
    </AdminLayout>
  );
}
