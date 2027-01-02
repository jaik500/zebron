/**
 * Public-facing Zebron applications shown on /apps (All apps).
 * Add an app here to list it; featureKey ties it to the on/off switch in
 * Admin → Configuration. Text is English; French is in core/i18n/fr/apps.ts.
 */

import { storiesOpen } from '../../stories/stories';

export interface PublicAppGroup {
  key: string;
  title: string;
  description: string;
  icon: string;
  /** Tailwind classes for the icon chip. */
  tone: string;
}

export interface PublicApp {
  key: string;
  group: string;
  title: string;
  description: string;
  audience: string;
  action: string;
  icon: string;
  route: string;
  /** Feature switch from Admin → Configuration; hidden when switched off. */
  featureKey?: string;
  requiresSignIn: boolean;
  /** Listed only while prices are published (Admin → Prices). */
  needsPrices?: boolean;
  /** Extra words people might search for. */
  keywords: string[];
}

export const PUBLIC_APP_GROUPS: PublicAppGroup[] = [
  { key: "find-help", title: "Find help", description: "Services and programs near you or online.", icon: "volunteer_activism", tone: "bg-teal-50 text-brand" },
  { key: "work-learning", title: "Work and learning", description: "Jobs, training and exam practice.", icon: "school", tone: "bg-sky-50 text-sky-700" },
  { key: "connect", title: "Connect and get support", description: "Talk with others and reach the Zebron team.", icon: "forum", tone: "bg-violet-50 text-violet-700" },
  { key: "tools", title: "Free tools", description: "Quick calculators and helpers.", icon: "calculate", tone: "bg-amber-50 text-amber-700" },
  { key: "organizations", title: "For organizations", description: "Bring your school, nonprofit or company onto Zebron.", icon: "domain", tone: "bg-emerald-50 text-emerald-700" },
  { key: "about", title: "About Zebron", description: "Who we are and how to support the work.", icon: "info", tone: "bg-slate-100 text-slate-600" },
];

/** Whether an app may be listed now: switched on, and prices published where it needs them. */
export function isListed(app: PublicApp, isAvailable: (featureKey: string) => boolean, pricesPublished: boolean): boolean {
  return (!app.featureKey || isAvailable(app.featureKey)) && (!app.needsPrices || pricesPublished);
}

/** Listed while the stories are open (storiesOpen). */
const STORIES_APP: PublicApp = {
  key: "stories",
  group: "tools",
  title: "Stories for children",
  description: "New stories from Cameroon for children of about 7 to 12, to read on the phone or print. No account, no ads.",
  audience: "For children, parents and teachers",
  action: "Read",
  icon: "menu_book",
  route: "/stories",
  requiresSignIn: false,
  keywords: ["children", "kids", "stories", "reading", "books", "histoires", "contes", "enfants", "lire"],
};

export const PUBLIC_APPS: PublicApp[] = [
  {
    key: "resources",
    group: "find-help",
    title: "Resources directory",
    description: "Search services for food, housing, health, legal help, money and more, near you or online.",
    audience: "For anyone looking for help",
    action: "Browse resources",
    icon: "library_books",
    route: "/resources",
    featureKey: "resources",
    requiresSignIn: false,
    keywords: ["services", "help", "food", "housing", "health", "legal"],
  },
  {
    key: "submit",
    group: "find-help",
    title: "Submit a resource",
    description: "Know a service that helps people? Suggest it and our team will review it for the directory.",
    audience: "For community members and organizations",
    action: "Suggest a resource",
    icon: "add_location_alt",
    route: "/submit",
    featureKey: "resources",
    requiresSignIn: true,
    keywords: ["suggest", "add", "share"],
  },
  {
    key: "jobs",
    group: "work-learning",
    title: "Job Board",
    description: "Open jobs, including federal jobs in IT, healthcare, the armed forces and finance. Save jobs and set alerts.",
    audience: "For job seekers",
    action: "Find jobs",
    icon: "work",
    route: "/jobs",
    requiresSignIn: false,
    keywords: ["employment", "career", "hiring", "work"],
  },
  {
    key: "training",
    group: "work-learning",
    title: "Career Paths",
    description: "Pick a role and follow a roadmap of skills, courses, projects and certifications to get there.",
    audience: "For learners and career changers",
    action: "Explore career paths",
    icon: "route",
    route: "/courses/careers",
    requiresSignIn: false,
    keywords: ["training", "courses", "career", "roadmap", "skills"],
  },
  {
    key: "test-center",
    group: "work-learning",
    title: "Test Center",
    description: "Part of Zebron Learning. Practise with quizzes and practice tests, track your results and get ready for course exams and certifications.",
    audience: "For students and professionals",
    action: "Open the Test Center",
    icon: "quiz",
    route: "/test-center",
    featureKey: "test-center",
    requiresSignIn: true,
    keywords: ["exam", "quiz", "certification", "practice", "test", "learning"],
  },
  {
    key: "learning",
    group: "work-learning",
    title: "Zebron Learning",
    description: "Your learning in one place: courses with lessons, final exams and certificates, plus Test Center practice. Pick up where you left off.",
    audience: "For learners and teams",
    action: "Open Zebron Learning",
    icon: "school",
    route: "/courses",
    requiresSignIn: false,
    keywords: ["learning", "my learning", "courses", "test center", "quiz", "certificate", "training", "learning lab"],
  },
  {
    key: "courses",
    group: "work-learning",
    title: "Courses",
    description: "Part of Zebron Learning. Short lessons with quick checks, a final exam and a certificate at the end.",
    audience: "For learners and teams",
    action: "Browse courses",
    icon: "menu_book",
    route: "/courses",
    requiresSignIn: false,
    keywords: ["lessons", "learn", "course", "training", "certificate", "learning lab"],
  },
  {
    key: "knowledge",
    group: "connect",
    title: "Knowledge Center",
    description: "Articles, guides and answers from Zebron on a wide range of topics. Like, share and report articles.",
    audience: "For everyone",
    action: "Read articles",
    icon: "menu_book",
    route: "/knowledge",
    requiresSignIn: false,
    keywords: ["help", "guide", "how to", "faq", "articles", "documentation", "troubleshooting"],
  },
  {
    key: "blog",
    group: "connect",
    title: "Zebron Blog",
    description: "Career advice, skills, employer insights and Zebron news. React to posts and join the conversation.",
    audience: "For everyone",
    action: "Read the blog",
    icon: "article",
    route: "/blog",
    requiresSignIn: false,
    keywords: ["news", "stories", "articles", "posts", "careers", "updates"],
  },
  {
    key: "community",
    group: "connect",
    title: "RondConnect",
    description: "Ask questions, share updates and connect with people and organizations on Zebron.",
    audience: "For everyone on Zebron",
    action: "Join the conversation",
    icon: "groups",
    route: "/community",
    featureKey: "community",
    requiresSignIn: true,
    keywords: ["posts", "chat", "network", "discussion"],
  },
  {
    key: "support",
    group: "connect",
    title: "Help & Support",
    description: "Ask the help assistant, read help articles or open a ticket with the Zebron team.",
    audience: "For anyone who needs a hand",
    action: "Get help",
    icon: "support_agent",
    route: "/support",
    requiresSignIn: false,
    keywords: ["ticket", "assistant", "problem", "question"],
  },
  {
    key: "book-zebron",
    group: "connect",
    title: "Book an appointment with Zebron",
    description: "Choose a time to meet the Zebron team: coaching, resume reviews, help with your account and more. No account needed.",
    audience: "For anyone who wants to talk with us",
    action: "Book a time",
    icon: "event_available",
    // Zebron's own booking page (its organization's Appointments, booking address "zebron").
    route: "/book/zebron",
    featureKey: "appointments",
    requiresSignIn: false,
    keywords: ["appointment", "booking", "book", "meeting", "coaching", "resume", "call", "rendez-vous"],
  },
  {
    key: "contact",
    group: "connect",
    title: "Contact us",
    description: "Send a message to the Zebron team about partnerships, feedback or anything else.",
    audience: "For partners, press and the public",
    action: "Send a message",
    icon: "mail",
    route: "/contact",
    requiresSignIn: false,
    keywords: ["email", "message", "partnership"],
  },
  {
    key: "tax-calculator",
    group: "tools",
    title: "Tax & Pay Calculator",
    description: "Estimate your take-home pay after federal, state and local taxes.",
    audience: "For workers and job seekers",
    action: "Calculate my pay",
    icon: "calculate",
    route: "/tax-calculator",
    requiresSignIn: false,
    keywords: ["salary", "paycheck", "income", "tax", "wage"],
  },
  {
    key: "kids-games",
    group: "tools",
    title: "Kids games",
    description: "Free learning games for children aged 4 to 12: counting, letters, market sums and Cameroon. No account, no ads.",
    audience: "For children, parents and teachers",
    action: "Play",
    icon: "sports_esports",
    route: "/kids",
    requiresSignIn: false,
    keywords: ["children", "kids", "games", "puzzle", "jigsaw", "riddles", "devinettes", "learning", "school", "jeux", "enfants"],
  },
  ...(storiesOpen() ? [STORIES_APP] : []),
  {
    key: "prices",
    group: "organizations",
    title: "Zebron prices",
    description: "What each application and package costs, and what is free.",
    audience: "For organizations of every size",
    action: "See prices",
    icon: "sell",
    route: "/pricing",
    needsPrices: true,
    requiresSignIn: false,
    keywords: ["price", "pricing", "cost", "fees", "packages", "plans", "subscription", "free", "tarif", "prix", "coût", "cout", "formule", "abonnement", "gratuit"],
  },
  {
    key: "apply",
    group: "organizations",
    title: "Apply as an organization",
    description: "Bring your organization onto Zebron to use Community, Test Center, Knowledge Center and more with your people.",
    audience: "For schools, nonprofits and companies",
    action: "Start an application",
    icon: "domain_add",
    route: "/organizations/apply",
    requiresSignIn: true,
    keywords: ["partner", "school", "nonprofit", "company", "onboarding"],
  },
  {
    key: "partner-portal",
    group: "organizations",
    title: "Partner Portal",
    description: "Members of a partner organization open their dashboard, applications and settings here.",
    audience: "For members of partner organizations",
    action: "Open the Partner Portal",
    icon: "dashboard",
    route: "/partner",
    requiresSignIn: true,
    keywords: ["organization", "dashboard", "members", "partner"],
  },
  {
    key: "about",
    group: "about",
    title: "About Zebron",
    description: "Our mission, our team and how Zebron connects people with opportunity.",
    audience: "For everyone",
    action: "Learn about us",
    icon: "info",
    route: "/about",
    requiresSignIn: false,
    keywords: ["mission", "team"],
  },
  {
    key: "donate",
    group: "about",
    title: "Donate",
    description: "Support free resources, tools and programs for people who need them.",
    audience: "For supporters",
    action: "Make a donation",
    icon: "favorite",
    route: "/donate",
    requiresSignIn: false,
    keywords: ["give", "support", "donation"],
  },
];
