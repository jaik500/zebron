import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  // =====================================================
  // HOME PAGE
  //
  // Ready to read from the server, so a slow phone shows it at
  // once. src/server/cameroon-home.ts sends visitors in Cameroon
  // the empty shell instead: the browser takes them to /cm.
  // =====================================================
  { path: '', renderMode: RenderMode.Server, headers: { 'Cache-Control': 'private, no-cache' } },

  // =====================================================
  // PUBLIC RESOURCE DETAIL
  //
  // Resource detail pages can continue to use SSR.
  // =====================================================
  {
    path: 'resources/:slug',
    renderMode: RenderMode.Server,
  },
  // The directory itself: ready to read from the server (directoryFirstViewResolver).
  { path: 'resources', renderMode: RenderMode.Server },

  // =====================================================
  // ALL OTHER ROUTES
  //
  // Authenticated routes such as the admin area need
  // Firebase Authentication state from the browser.
  //
  // The SSR server cannot access the browser's Firebase
  // authentication session, so these routes render
  // on the client.
  // =====================================================
  // =====================================================
  // PUBLIC JOB PAGES
  //
  // Rendered on the server so Google reads each job and its
  // JobPosting data (Google job search). The job is loaded by
  // jobResolver before rendering.
  // =====================================================
  // My applications and My employment are signed-in pages: render them in the browser, or the
  // server (which doesn't know who is signed in) sends everyone to /login.
  { path: 'jobs', renderMode: RenderMode.Server },
  { path: 'jobs/my', renderMode: RenderMode.Client },
  { path: 'jobs/applications', renderMode: RenderMode.Client },
  { path: 'jobs/employment', renderMode: RenderMode.Client },
  {
    path: 'jobs/:id',
    renderMode: RenderMode.Server,
  },

  // Bootcamps directory: rendered on the server with every bootcamp and
  // its programs (bootcampDirectoryResolver) so Google can read it.
  {
    path: 'bootcamps',
    renderMode: RenderMode.Server,
  },

  // Public blog and Zebron courses: rendered on the server with the post,
  // feed, course or catalog already loaded (route resolvers), plus their
  // title, description, canonical link and JSON-LD (SeoService), so Google
  // reads them. Sign-in-only pages under the same paths stay in the browser.
  // Free Tax & Pay Calculator: its own page in search results.
  { path: 'tax-calculator', renderMode: RenderMode.Server },
  // Prices: rendered on the server with the published prices (pricingResolver).
  { path: 'pricing', renderMode: RenderMode.Server },
  // Cameroon front door: rendered on the server in French, so Google reads it.
  { path: 'cm', renderMode: RenderMode.Server },
  { path: 'cm/ressources', renderMode: RenderMode.Server },
  // Zebron Kids landing pages (the games themselves are random: browser).
  { path: 'kids', renderMode: RenderMode.Server },
  { path: 'cm/jeux', renderMode: RenderMode.Server },
  // Zebron Stories: rendered on the server so the text is there at once and Google reads it.
  { path: 'stories', renderMode: RenderMode.Server },
  { path: 'stories/:slug', renderMode: RenderMode.Server },
  { path: 'cm/histoires', renderMode: RenderMode.Server },
  { path: 'cm/histoires/:slug', renderMode: RenderMode.Server },
  { path: 'blog', renderMode: RenderMode.Server },
  { path: 'blog/manage', renderMode: RenderMode.Client },
  { path: 'blog/write', renderMode: RenderMode.Client },
  { path: 'blog/write/:postId', renderMode: RenderMode.Client },
  { path: 'blog/:postId', renderMode: RenderMode.Server },
  { path: 'courses/catalog', renderMode: RenderMode.Server },
  { path: 'courses/manage', renderMode: RenderMode.Client },
  { path: 'courses/coding-lab', renderMode: RenderMode.Client },
  { path: 'courses/documents', renderMode: RenderMode.Client },
  { path: 'courses/certificates', renderMode: RenderMode.Client },
  { path: 'courses/certifications', renderMode: RenderMode.Client },
  { path: 'courses/careers', renderMode: RenderMode.Client },
  { path: 'courses/:courseId', renderMode: RenderMode.Server },

  {
    path: '**',
    renderMode: RenderMode.Client,
  },
];
