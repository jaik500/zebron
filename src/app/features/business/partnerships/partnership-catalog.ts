/**
 * Labels and guided flows for Business Operations → Partnerships.
 * The templates themselves live in docs/library/03-business-operations/
 * partnerships (generated into partnership-templates.generated.ts).
 */
import { PARTNERSHIP_TEMPLATES } from './partnership-templates.generated';
import { PartnershipTemplateCategory, PartnershipTemplateSource } from './partnership-template.engine';

export interface PartnershipCategoryInfo {
  key: PartnershipTemplateCategory;
  title: string;
  description: string;
  icon: string;
}

export const PARTNERSHIP_CATEGORIES: readonly PartnershipCategoryInfo[] = [
  { key: 'content', title: 'Content partnerships', description: 'YouTube creators, publishers and educators whose content Zebron shows.', icon: 'smart_display' },
  { key: 'media', title: 'Media and interviews', description: 'Interviews with officials, experts and ordinary people; photo and video releases.', icon: 'mic' },
  { key: 'corporate', title: 'Corporate and institutional partnerships', description: 'Companies, universities, NGOs and public bodies.', icon: 'handshake' },
  { key: 'sponsorship', title: 'Sponsorships and advertising', description: 'Sponsors, advertisers, brand placement and disclosure.', icon: 'campaign' },
  { key: 'contributors', title: 'Contributors', description: 'Writers, guest authors, photographers and volunteers.', icon: 'edit_note' },
  { key: 'technology', title: 'Technology partnerships', description: 'APIs, service providers, software licenses and data processing.', icon: 'hub' },
  { key: 'outreach', title: 'Partnership Outreach Kit', description: 'Company profile, proposal, invitation letter and follow-up email.', icon: 'send' },
];

/** Questions shown for the choices a template offers (option blocks). */
export const CHOICE_QUESTIONS: Readonly<Record<string, { question: string; values: Record<string, string> }>> = {
  review: { question: 'Does the participant review it before publication?', values: { yes: 'Yes, they review it first', no: 'No review before publication' } },
  excerpts: { question: 'Are excerpts allowed?', values: { yes: 'Yes, short excerpts may be used', no: 'No, only the full version' } },
  compensation: { question: 'Is there compensation?', values: { yes: 'Yes, paid', no: 'No payment' } },
  anonymous: { question: 'Is the participant named or anonymous?', values: { no: 'Named', yes: 'Anonymous' } },
  exclusive: { question: 'Is it exclusive?', values: { yes: 'Exclusive', no: 'Not exclusive' } },
  download: { question: 'May Zebron host copies of the files?', values: { no: 'No: embedding or links only', yes: 'Yes: Zebron may host copies' } },
  ownership: { question: 'Who owns the work made together?', values: { joint: 'Owned jointly', creator: 'The creator owns it', zebron: 'Zebron owns it' } },
  certificates: { question: 'Joint certificates for learners?', values: { yes: 'Yes', no: 'No' } },
  commercial: { question: 'May the images be used in paid advertising?', values: { yes: 'Yes', no: 'No, editorial use only' } },
  assignment: { question: 'Does the contributor assign copyright or license it?', values: { yes:'Assigns copyright to Zebron', no: 'Keeps copyright, licenses it' } },
  reference: { question: 'May the provider show the work in its portfolio?', values: { yes: 'Yes', no: 'No' } },
  stage: { question: 'Which follow-up is it?', values: { 'no-reply': 'No reply yet', 'after-call': 'After a call' } },
};

export function choiceQuestion(key: string): string {
  return CHOICE_QUESTIONS[key]?.question ?? key;
}

export function choiceValueLabel(key: string, value: string): string {
  return CHOICE_QUESTIONS[key]?.values[value] ?? value;
}

/**
 * "Create new engagement": a guided start for the most common situations.
 * `questions` are the placeholders asked first (the rest are under
 * "More details"); `related` are other templates usually sent with it.
 */
export interface EngagementType {
  key: string;
  title: string;
  description: string;
  icon: string;
  templateKey: string;
  questions: string[];
  related: string[];
}

export const ENGAGEMENT_TYPES: readonly EngagementType[] = [
  {
    key: 'interview',
    title: 'Interview',
    description: 'An official, an expert or an ordinary person gives an interview.',
    icon: 'mic',
    templateKey: 'interview-consent-release',
    questions: ['Participant name', 'Participant organization', 'Participant title', 'Interview topic', 'Recording format', 'Interview date', 'Publication channels', 'Application or project', 'Compensation'],
    related: ['interview-invitation-letter', 'interview-preparation-questionnaire', 'photography-video-release'],
  },
  {
    key: 'executive-interview',
    title: 'Executive interview',
    description: 'A leader or official speaking for their organization.',
    icon: 'record_voice_over',
    templateKey: 'executive-interview-agreement',
    questions: ['Participant name', 'Participant title', 'Participant organization', 'Interview topic', 'Recording format', 'Interview date', 'Publication channels', 'Application or project'],
    related: ['interview-invitation-letter', 'interview-preparation-questionnaire'],
  },
  {
    key: 'creator',
    title: 'YouTube creator or publisher',
    description: 'Show a creator\'s existing videos or articles on Zebron.',
    icon: 'smart_display',
    templateKey: 'content-distribution-license',
    questions: ['Creator name', 'Creator organization', 'Channel name and URL', 'Content description', 'Application or project', 'Publication channels', 'Compensation'],
    related: ['outreach-invitation-letter', 'content-collaboration-agreement'],
  },
  {
    key: 'institution',
    title: 'University or institution',
    description: 'A memorandum of understanding with a university, school, NGO or public body.',
    icon: 'account_balance',
    templateKey: 'memorandum-of-understanding',
    questions: ['Partner organization', 'Partner signatory name and title', 'Partnership summary', 'Application or project', 'Territory'],
    related: ['partnership-proposal', 'educational-content-partnership'],
  },
  {
    key: 'sponsor',
    title: 'Sponsor',
    description: 'A company or foundation sponsoring a program, event or series.',
    icon: 'campaign',
    templateKey: 'sponsorship-agreement',
    questions: ['Sponsor name', 'Sponsor signatory name and title', 'Program, event or series name', 'Application or project', 'Amount and currency', 'Start date', 'End date'],
    related: ['sponsorship-proposal', 'sponsored-content-disclosure'],
  },
  {
    key: 'contributor',
    title: 'Contributor',
    description: 'A regular writer, translator or video contributor.',
    icon: 'edit_note',
    templateKey: 'contributor-agreement',
    questions: ['Contributor name', 'Contributor email', 'Type of contributions', 'Application or project', 'Credit line'],
    related: ['guest-author-agreement', 'volunteer-agreement'],
  },
  {
    key: 'technology',
    title: 'Technology partner',
    description: 'A technology company whose product is combined with Zebron.',
    icon: 'hub',
    templateKey: 'technology-partnership-agreement',
    questions: ['Partner organization', 'Partner signatory name and title', 'Partner product', 'Application or project', 'Territory'],
    related: ['api-integration-agreement', 'data-processing-agreement-partners'],
  },
];

/** The applications and projects an agreement can belong to. */
export const PARTNERSHIP_APPLICATIONS: readonly { key: string; label: string }[] = [
  { key: 'rondconnect', label: 'RondConnect' },
  { key: 'learning', label: 'Learning' },
  { key: 'test-center', label: 'Test Center' },
  { key: 'jobs', label: 'Jobs' },
  { key: 'resources', label: 'Resources' },
  { key: 'marketplace', label: 'Marketplace' },
  { key: 'blog', label: 'Blog' },
  { key: 'pos', label: 'Zebron POS' },
  { key: 'platform', label: 'Zebron (whole platform)' },
  { key: 'other', label: 'Other project' },
];

export function applicationLabel(key: string | null | undefined): string {
  return PARTNERSHIP_APPLICATIONS.find((application) => application.key === key)?.label ?? key ?? '';
}

export function templatesInCategory(category: string): PartnershipTemplateSource[] {
  return PARTNERSHIP_TEMPLATES.filter((template) => template.category === category);
}

export function findTemplate(key: string | null | undefined): PartnershipTemplateSource | undefined {
  return PARTNERSHIP_TEMPLATES.find((template) => template.key === key);
}

/** Agreement types that contain sensitive personal material: restricted by default. */
export const SENSITIVE_TEMPLATE_KEYS: readonly string[] = [
  'interview-consent-release',
  'executive-interview-agreement',
  'photography-video-release',
  'interview-preparation-questionnaire',
  'photography-submission-release',
  'data-sharing-agreement',
  'data-processing-agreement-partners',
  'volunteer-agreement',
];

export { PARTNERSHIP_TEMPLATES };
