import { api, apiClient, ApiClientError, isApiClientError } from '../client.js';

/**
 * With `responseType: 'blob'` an error body arrives as a Blob: read its JSON envelope so the
 * dashboard shows the backend's Arabic message (e.g. "المستند غير موجود").
 * @param {unknown} error
 */
async function blobErrorToApiError(error) {
  if (!isApiClientError(error) || !(error.details instanceof Blob)) return error;
  try {
    const body = JSON.parse(await error.details.text());
    if (body && body.success === false && typeof body.message === 'string') {
      return new ApiClientError(body.message, error.kind, error.status, { code: body.code ?? null, fieldErrors: body.errors ?? {} });
    }
  } catch {
    /* not JSON: keep the generic error */
  }
  return error;
}

/**
 * Admin Dashboard endpoints (/api/admin). The backend only answers signed-in admins (role
 * checked on every request); everyone else gets 401 / 403.
 */
const json = { headers: { 'Content-Type': 'application/json' } };
const flowUrl = (serviceId, rest = '') => `/admin/questionnaires/${encodeURIComponent(serviceId)}${rest}`;

export const adminApi = {
  overview: () => api.get('/admin/overview'),
  icons: () => api.get('/admin/icons'),

  /** @param {File} file */
  uploadImage: (file) => {
    const body = new FormData();
    body.append('image', file);
    // multipart: axios drops the JSON content type and the browser sets the boundary.
    return api.post('/admin/uploads/image', body, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 60_000 });
  },

  // Services
  services: () => api.get('/admin/services'),
  createService: (body) => api.post('/admin/services', body, json),
  updateService: (id, body) => api.patch(`/admin/services/${encodeURIComponent(id)}`, body, json),
  reorderServices: (parentId, orderedIds) => api.put('/admin/services/reorder', { parentId, orderedIds }, json),
  serviceImpact: (id) => api.get(`/admin/services/${encodeURIComponent(id)}/impact`),
  deleteService: (id, force = false) => api.delete(`/admin/services/${encodeURIComponent(id)}${force ? '?force=true' : ''}`),
  /** Clears the service's custom SEO values: its generated defaults apply again. */
  restoreServiceSeo: (id) => api.post(`/admin/services/${encodeURIComponent(id)}/seo/restore-defaults`, {}, json),

  // Slugs (addresses) and old addresses
  /** @param {'service' | 'page'} kind @param {string} slug @param {string} [exclude] service id / page key being edited */
  checkSlug: (kind, slug, exclude) => api.get('/admin/slugs/check', { params: { kind, slug, ...(exclude && { exclude }) } }),
  redirects: () => api.get('/admin/redirects'),
  /** Server-side 301 rules of the website (.htaccess): real synchronization state, and "sync now". */
  redirectSync: () => api.get('/admin/redirects/sync'),
  runRedirectSync: () => api.post('/admin/redirects/sync', {}, json),

  // Quick health check
  healthCheck: () => api.get('/admin/health-check'),
  updateHealthCheckSettings: (body) => api.put('/admin/health-check/settings', body, json),
  createQuestion: (body) => api.post('/admin/health-check/questions', body, json),
  updateQuestion: (id, body) => api.patch(`/admin/health-check/questions/${encodeURIComponent(id)}`, body, json),
  reorderQuestions: (orderedIds) => api.put('/admin/health-check/questions/reorder', { orderedIds }, json),
  questionImpact: (id) => api.get(`/admin/health-check/questions/${encodeURIComponent(id)}/impact`),
  deleteQuestion: (id, force = false) => api.delete(`/admin/health-check/questions/${encodeURIComponent(id)}${force ? '?force=true' : ''}`),

  // "أسئلة الخدمات": the guided questions of each service
  questionnaires: () => api.get('/admin/questionnaires'),
  questionnaire: (serviceId) => api.get(flowUrl(serviceId)),
  saveQuestionnaireSettings: (serviceId, body) => api.put(flowUrl(serviceId, '/settings'), body, json),
  createFlowQuestion: (serviceId, body) => api.post(flowUrl(serviceId, '/questions'), body, json),
  updateFlowQuestion: (serviceId, id, body) => api.patch(flowUrl(serviceId, `/questions/${encodeURIComponent(id)}`), body, json),
  reorderFlowQuestions: (serviceId, orderedIds) => api.put(flowUrl(serviceId, '/questions/reorder'), { orderedIds }, json),
  /** "السعر الاسترشادي" of the final step: { rules (priority order), fallback }. */
  saveQuestionnairePricing: (serviceId, body) => api.put(flowUrl(serviceId, '/pricing'), body, json),
  /** 409 QUESTION_IN_USE (with the answers that lead to it) unless `force`. */
  deleteFlowQuestion: (serviceId, id, force = false) => api.delete(flowUrl(serviceId, `/questions/${encodeURIComponent(id)}${force ? '?force=true' : ''}`)),

  // Users (read-only, no internal ids: a user is addressed by email)
  users: (params) => api.get('/admin/users', { params }),
  userDetails: (email) => api.get('/admin/users/details', { params: { email } }),

  // Customer documents (read-only: view and download)
  documentsSummary: () => api.get('/admin/documents/summary'),
  documentCustomers: (params) => api.get('/admin/documents/customers', { params }),
  customerDocuments: (params) => api.get('/admin/documents/customers/documents', { params }),
  /**
   * The file as a Blob, fetched with the admin session (the API never exposes public file URLs).
   * @param {string} id @param {'inline' | 'attachment'} disposition @returns {Promise<Blob>}
   */
  documentFile: async (id, disposition = 'attachment') => {
    try {
      const response = await apiClient.get(`/admin/documents/${encodeURIComponent(id)}/file`, {
        params: { disposition },
        responseType: 'blob',
        timeout: 120_000,
      });
      return response.data;
    } catch (error) {
      throw await blobErrorToApiError(error);
    }
  },

  /** The customer who uploaded a document (notification links). */
  documentCustomer: (id) => api.get(`/admin/documents/${encodeURIComponent(id)}/customer`),

  // "تواصل معانا": contact details, social links, and the customers' messages
  contactSettings: () => api.get('/admin/contact/settings'),
  saveContactSettings: (body) => api.put('/admin/contact/settings', body, json),
  contactMessages: (params) => api.get('/admin/contact/messages', { params }),
  contactMessage: (id) => api.get(`/admin/contact/messages/${encodeURIComponent(id)}`),
  contactStatus: (id, status) => api.patch(`/admin/contact/messages/${encodeURIComponent(id)}/status`, { status }, json),
  /** @param {{ body: string, destination?: object | null, appointment?: object | null }} body */
  contactReply: (id, body) => api.post(`/admin/contact/messages/${encodeURIComponent(id)}/replies`, body, { ...json, timeout: 45_000 }),
  deleteContactMessage: (id) => api.delete(`/admin/contact/messages/${encodeURIComponent(id)}`),

  // Review requests ("طلبات المراجعة"). Every action returns the whole updated request (AdminDetail).
  reviewRequests: (params) => api.get('/admin/review-requests', { params }),
  reviewReviewers: () => api.get('/admin/review-requests/reviewers'),
  reviewRequest: (id) => api.get(`/admin/review-requests/${encodeURIComponent(id)}`),
  reviewEvents: (id, params) => api.get(`/admin/review-requests/${encodeURIComponent(id)}/events`, { params }),
  /** @param {{ status: string, message?: string, destination?: object | null, appointment?: object | null }} body */
  reviewChangeStatus: (id, body) => api.post(`/admin/review-requests/${encodeURIComponent(id)}/status`, body, json),
  /** @param {string | null} adminId null clears the reviewer */
  reviewAssign: (id, adminId) => api.post(`/admin/review-requests/${encodeURIComponent(id)}/assign`, { adminId }, json),
  /** @param {{ body: string, destination?: object | null, appointment?: object | null }} body */
  reviewMessage: (id, body) => api.post(`/admin/review-requests/${encodeURIComponent(id)}/messages`, body, json),
  reviewNote: (id, body) => api.post(`/admin/review-requests/${encodeURIComponent(id)}/notes`, { body }, json),
  reviewSendOffer: (id, body) => api.post(`/admin/review-requests/${encodeURIComponent(id)}/offers`, body, json),
  /**
   * Uploads a DQA file (multipart). `onProgress(0..100)` follows the upload.
   * @param {string} id
   * @param {{ file: File, kind: string, name: string, description?: string, customerVisible: boolean }} fields
   * @param {(percent: number) => void} [onProgress]
   */
  reviewUploadFile: (id, { file, kind, name, description, customerVisible }, onProgress) => {
    const body = new FormData();
    body.append('kind', kind);
    body.append('name', name);
    if (description) body.append('description', description);
    body.append('customerVisible', customerVisible ? 'true' : 'false');
    body.append('file', file);
    return api.post(`/admin/review-requests/${encodeURIComponent(id)}/files`, body, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 180_000,
      onUploadProgress: (event) => {
        if (onProgress && event.total) onProgress(Math.min(100, Math.round((event.loaded / event.total) * 100)));
      },
    });
  },
  /** @param {{ name?: string, description?: string | null, kind?: string, customerVisible?: boolean }} body */
  reviewUpdateFile: (id, fileId, body) => api.patch(`/admin/review-requests/${encodeURIComponent(id)}/files/${encodeURIComponent(fileId)}`, body, json),
  /**
   * A DQA file of the request as a Blob (admin session; no public URL exists).
   * @param {string} id @param {string} fileId @param {'inline' | 'attachment'} disposition @returns {Promise<Blob>}
   */
  reviewFile: async (id, fileId, disposition = 'attachment') => {
    try {
      const response = await apiClient.get(`/admin/review-requests/${encodeURIComponent(id)}/files/${encodeURIComponent(fileId)}`, {
        params: { disposition },
        responseType: 'blob',
        timeout: 120_000,
      });
      return response.data;
    } catch (error) {
      throw await blobErrorToApiError(error);
    }
  },

  // Notification campaigns (saving never sends; send() queues the confirmed campaign)
  campaignConfig: () => api.get('/admin/notifications/config'),
  campaigns: (params) => api.get('/admin/notifications/campaigns', { params }),
  campaign: (id) => api.get(`/admin/notifications/campaigns/${encodeURIComponent(id)}`),
  createCampaign: (body) => api.post('/admin/notifications/campaigns', body, json),
  updateCampaign: (id, body) => api.patch(`/admin/notifications/campaigns/${encodeURIComponent(id)}`, body, json),
  deleteCampaign: (id) => api.delete(`/admin/notifications/campaigns/${encodeURIComponent(id)}`),
  sendCampaign: (id, body) => api.post(`/admin/notifications/campaigns/${encodeURIComponent(id)}/send`, body, json),

  // Website SEO per page
  // Managed content pages (draft, publish, discard).
  contentPages: () => api.get('/admin/pages'),
  contentPage: (key) => api.get(`/admin/pages/${encodeURIComponent(key)}`),
  saveContentDraft: (key, expectedRevision, content) => api.put(`/admin/pages/${encodeURIComponent(key)}/draft`, { expectedRevision, content }, json),
  publishContentPage: (key, body) => api.post(`/admin/pages/${encodeURIComponent(key)}/publish`, body, json),
  discardContentDraft: (key, expectedRevision) => api.post(`/admin/pages/${encodeURIComponent(key)}/discard`, { expectedRevision }, json),
  /** @param {{ title: string, slug?: string, layout: 'sections' | 'legal', showInMenu?: boolean }} body */
  createContentPage: (body) => api.post('/admin/pages', body, json),
  /** @param {{ slug?: string, showInMenu?: boolean, confirmSlugChange?: boolean }} body */
  updateContentPageSettings: (key, body) => api.patch(`/admin/pages/${encodeURIComponent(key)}/settings`, body, json),
  deleteContentPage: (key) => api.delete(`/admin/pages/${encodeURIComponent(key)}`),
  reorderContentPages: (orderedKeys) => api.put('/admin/pages/reorder', { orderedKeys }, json),

  // "إدارة الأسعار" (public: GET /api/pricing)
  pricing: () => api.get('/admin/pricing'),
  /** Items of "أسعارنا" a "السعر الاسترشادي" can point to, with their availability. */
  pricingOptions: () => api.get('/admin/pricing/options'),
  savePricingSettings: (body) => api.put('/admin/pricing/settings', body, json),
  createPricingSection: (body) => api.post('/admin/pricing/sections', body, json),
  updatePricingSection: (id, body) => api.patch(`/admin/pricing/sections/${encodeURIComponent(id)}`, body, json),
  deletePricingSection: (id) => api.delete(`/admin/pricing/sections/${encodeURIComponent(id)}`),
  reorderPricingSections: (orderedIds) => api.put('/admin/pricing/sections/reorder', { orderedIds }, json),
  createPricingItem: (sectionId, body) => api.post(`/admin/pricing/sections/${encodeURIComponent(sectionId)}/items`, body, json),
  updatePricingItem: (sectionId, itemId, body) =>
    api.patch(`/admin/pricing/sections/${encodeURIComponent(sectionId)}/items/${encodeURIComponent(itemId)}`, body, json),
  deletePricingItem: (sectionId, itemId) => api.delete(`/admin/pricing/sections/${encodeURIComponent(sectionId)}/items/${encodeURIComponent(itemId)}`),
  reorderPricingItems: (sectionId, orderedIds) => api.put(`/admin/pricing/sections/${encodeURIComponent(sectionId)}/items/reorder`, { orderedIds }, json),

  // "أيقونة التطبيق" (public: GET /api/app-icon): { selected, active, effective, icons, updatedAt, updatedBy }
  appIcon: () => api.get('/admin/app-icon'),
  /** @param {{ selected: 'default'|'ramadan'|'eid', active: boolean }} body */
  saveAppIcon: (body) => api.put('/admin/app-icon', body, json),

  // "إدارة الآلة الحاسبة" (public: GET /api/calculators)
  calculators: () => api.get('/admin/calculators'),
  saveCalculatorSettings: (body) => api.put('/admin/calculators/settings', body, json),
  updateCalculatorPage: (key, body) => api.patch(`/admin/calculators/pages/${encodeURIComponent(key)}`, body, json),
  reorderCalculatorPages: (orderedKeys) => api.put('/admin/calculators/pages/reorder', { orderedKeys }, json),
  reorderCalculatorTools: (pageKey, orderedKeys) => api.put(`/admin/calculators/pages/${encodeURIComponent(pageKey)}/tools/reorder`, { orderedKeys }, json),
  /** title, description, icon, isVisible, isEnabled, texts (labels). */
  updateCalculatorTool: (key, body) => api.patch(`/admin/calculators/tools/${encodeURIComponent(key)}`, body, json),
  /** Tax rules: saved as a draft, applied only by publishCalculatorDraft. */
  saveCalculatorDraft: (key, config) => api.put(`/admin/calculators/tools/${encodeURIComponent(key)}/draft`, { config }, json),
  discardCalculatorDraft: (key) => api.delete(`/admin/calculators/tools/${encodeURIComponent(key)}/draft`),
  publishCalculatorDraft: (key) => api.post(`/admin/calculators/tools/${encodeURIComponent(key)}/publish`, { confirm: true }, json),
  /** Reference tables and the situation question (applied directly). */
  saveCalculatorContent: (key, config) => api.put(`/admin/calculators/tools/${encodeURIComponent(key)}/content`, { config }, json),
  /** Advisor questions and options; dryRun only reports the combinations kept / added / removed. */
  saveAdvisorQuestions: (key, questions, dryRun = false) => api.put(`/admin/calculators/tools/${encodeURIComponent(key)}/questions`, { questions, dryRun }, json),
  advisorOutcomes: (key, params) => api.get(`/admin/calculators/tools/${encodeURIComponent(key)}/outcomes`, { params }),
  /**
   * Recommendation / documents of a combination added in the Dashboard (no formula output): the
   * visible formulas are the only source of every workbook combination.
   * @param {{ field: 'recommendation'|'documents', source: 'formula'|'custom', text?: string }} body
   */
  approveAdvisorOutcome: (key, id, body) => api.patch(`/admin/calculators/tools/${encodeURIComponent(key)}/outcomes/${encodeURIComponent(id)}`, body, json),
  /** Admin fee of one combination, shown instead of the formula fee (audited). */
  setAdvisorFee: (key, id, fee) => api.put(`/admin/calculators/tools/${encodeURIComponent(key)}/outcomes/${encodeURIComponent(id)}/fee`, { fee }, json),
  /** Back to the formula fee of the workbook (audited). */
  restoreAdvisorFee: (key, id) => api.delete(`/admin/calculators/tools/${encodeURIComponent(key)}/outcomes/${encodeURIComponent(id)}/fee`),
  /** Fee audit trail: admin, old / new value, time. params: { page, limit, outcome? } */
  advisorFeeChanges: (key, params) => api.get(`/admin/calculators/tools/${encodeURIComponent(key)}/fee-changes`, { params }),
  /** Back to DQA_Dynamic_Client_System_v13.xlsx (tax rules come back as a draft). */
  restoreCalculatorTool: (key) => api.post(`/admin/calculators/tools/${encodeURIComponent(key)}/restore`, { confirm: true }, json),

  seoPages: () => api.get('/admin/seo/pages'),
  saveSeoPage: (key, body) => api.put(`/admin/seo/pages/${encodeURIComponent(key)}`, body, json),
  resetSeoPage: (key) => api.delete(`/admin/seo/pages/${encodeURIComponent(key)}`),
  /** "عودة للوضع الافتراضي": the page's original default SEO applies again. */
  restoreSeoDefaults: (key) => api.post(`/admin/seo/pages/${encodeURIComponent(key)}/restore-defaults`, {}, json),

  // "إدارة المسؤولين والصلاحيات" (every change is authorized again on the server)
  myAccess: () => api.get('/admin/access/me'),
  admins: () => api.get('/admin/access/admins'),
  updateAdmin: (id, body) => api.patch(`/admin/access/admins/${encodeURIComponent(id)}`, body, json),
  deactivateAdmin: (id) => api.post(`/admin/access/admins/${encodeURIComponent(id)}/deactivate`, {}, json),
  activateAdmin: (id) => api.post(`/admin/access/admins/${encodeURIComponent(id)}/activate`, {}, json),
  removeAdmin: (id) => api.delete(`/admin/access/admins/${encodeURIComponent(id)}`),
  lookupAccount: (email) => api.post('/admin/access/lookup', { email }, json),
  /** Registered accounts whose email contains `query` anywhere (server-side, at most 20). */
  searchAccounts: (query) => api.post('/admin/access/search', { query }, json),
  invitations: (status = 'pending') => api.get('/admin/access/invitations', { params: { status } }),
  invite: (body) => api.post('/admin/access/invitations', body, json),
  revokeInvitation: (id) => api.post(`/admin/access/invitations/${encodeURIComponent(id)}/revoke`, {}, json),
  roles: () => api.get('/admin/access/roles'),
  createRole: (body) => api.post('/admin/access/roles', body, json),
  updateRole: (id, body) => api.patch(`/admin/access/roles/${encodeURIComponent(id)}`, body, json),
  deleteRole: (id) => api.delete(`/admin/access/roles/${encodeURIComponent(id)}`),

  // "Logs" (read-only). params: { page, limit, email, module, action, result, from, to }
  logs: (params) => api.get('/admin/logs', { params }),
  log: (id) => api.get(`/admin/logs/${encodeURIComponent(id)}`),

  // "المقالات". params: { page, status, q }
  articles: (params) => api.get('/admin/articles', { params }),
  article: (id) => api.get(`/admin/articles/${encodeURIComponent(id)}`),
  createArticle: (body) => api.post('/admin/articles', body, json),
  saveArticle: (id, body) => api.put(`/admin/articles/${encodeURIComponent(id)}`, body, json),
  publishArticle: (id) => api.post(`/admin/articles/${encodeURIComponent(id)}/publish`, {}, json),
  unpublishArticle: (id) => api.post(`/admin/articles/${encodeURIComponent(id)}/unpublish`, {}, json),
  deleteArticle: (id) => api.delete(`/admin/articles/${encodeURIComponent(id)}`),
  articleLinkTargets: () => api.get('/admin/articles/link-targets'),
  /**
   * Article image (multipart): optimized by the API (resized, WebP); the same image is stored once.
   * @param {File} file
   * @returns {Promise<{ key: string, url: string, width: number, height: number }>}
   */
  uploadArticleImage: (file) => {
    const body = new FormData();
    body.append('image', file);
    return api.post('/admin/articles/images', body, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 120_000 });
  },
};

/** The invited account's side: open and answer a Dashboard invitation (any signed-in account). */
export const adminInvitationsApi = {
  get: (reference) => api.get(`/admin-invitations/${encodeURIComponent(reference)}`),
  /** @param {'accept' | 'reject'} decision */
  respond: (reference, decision) => api.post(`/admin-invitations/${encodeURIComponent(reference)}/respond`, { decision }, json),
};
