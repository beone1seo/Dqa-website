/**
 * Shapes of the public catalogue API (backend: modules/catalog, modules/health-check).
 *
 * @typedef {object} ServiceNode
 * @property {string} slug
 * @property {string} title
 * @property {string} listTitle
 * @property {string} category
 * @property {string} description
 * @property {string} subtitle
 * @property {string} icon
 * @property {string} imageUrl
 * @property {'icon' | 'image'} visualType  `image` only when an image is set
 * @property {string} heroImageUrl  header image of the service page
 * @property {string} pageTitle
 * @property {string} pageDescription
 * @property {{ title: string, description: string, ogImageUrl: string }} [seo]  website only
 * @property {string} subServicesHeading
 * @property {string} intro
 * @property {string} bookingAction
 * @property {string} keywords
 * @property {boolean} showOnHome
 * @property {ServiceNode[]} children
 *
 * @typedef {{ type: 'service', path: string[] } | { type: 'question', questionId: string } | { type: 'emergency' }} OptionAction
 * @typedef {{ id: string, label: string, description: string, icon: string, action: OptionAction }} HealthCheckOption
 * @typedef {{ id: string, text: string, hint: string, stepLabel: string, stepCaption: string, options: HealthCheckOption[] }} HealthCheckQuestion
 * @typedef {{ type: 'contact' } | { type: 'phone' | 'whatsapp' | 'url', value: string } | { type: 'service', path: string[] }} EmergencyAction
 *
 * @typedef {object} HealthCheckFlow
 * @property {boolean} available
 * @property {string} title
 * @property {string} badge
 * @property {string} heroTitle
 * @property {string} heroText
 * @property {string | null} startQuestionId
 * @property {HealthCheckQuestion[]} questions
 * @property {{ stepLabel: string, stepCaption: string, eyebrow: string, text: string, buttonText: string, action: EmergencyAction }} emergency
 */
export {};
