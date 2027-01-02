import { inject } from '@angular/core';
import { Router, Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { policyGuard } from './core/policies/policy.guard';
import { adminGuard } from './core/guards/admin.guard';
import { featureGuard } from './core/guards/feature.guard';
import { partnerAdminGuard } from './core/guards/partner-admin.guard';
import { partnerOrganizationGuard } from './core/guards/partner-organization.guard';
import { partnerRoleGuard } from './core/guards/partner-role.guard';
import { applicationAccessGuard } from './core/guards/application-access.guard';
import { testCenterOrganizationGuard } from './core/guards/test-center-organization.guard';
import { leaveCourseBuilderGuard } from './features/courses/builder/leave-course-builder.guard';
import { leaveDashboardsGuard } from './features/dashboards/leave-dashboards.guard';
import { leaveDocumentReaderGuard } from './features/documents/leave-document-reader.guard';
import { legacyJobSearch } from './features/jobs/job-search-params';
import { shopOrdersOpen } from './features/shop-orders/shop-open';
import { storiesOpen } from './features/stories/stories';
import { storyExists } from './features/stories/story-exists.guard';
import { resolveWithPage } from './core/performance/resolve-with-page';
import { cameroonFrontDoorGuard } from './core/country/cameroon-front-door.guard';
export const routes: Routes = [
    // =====================================================
    // PUBLIC
    // =====================================================
    // -----------------------------------------------------
    // HOME
    // -----------------------------------------------------
    {
        path: '',
        pathMatch: 'full',
        // Visitors in Cameroon go to Zebron Cameroon (/cm), unless they chose the global page.
        canActivate: [cameroonFrontDoorGuard],
        loadComponent: () => import('./features/home/pages/home/home.component').then((m) => m.HomeComponent),
    },
    // -----------------------------------------------------
    // CAMEROON FRONT DOOR (French first; a Cameroon domain can point here later)
    // -----------------------------------------------------
    {
        path: 'cm',
        loadComponent: () => import('./features/cameroon/cameroon-home.component').then((m) => m.CameroonHomeComponent),
    },
    {
        // Resources in Cameroon: the types, then the resources (French first).
        path: 'cm/ressources',
        canActivate: [featureGuard],
        data: {
            featureKey: 'resources',
        },
        loadComponent: () => import('./features/cameroon/cameroon-resources.component').then((m) => m.CameroonResourcesComponent),
    },
    { path: 'cm/resources', redirectTo: '/cm/ressources', pathMatch: 'full' },
    { path: 'cameroun', redirectTo: 'cm', pathMatch: 'full' },
    // -----------------------------------------------------
    // ZEBRON KIDS: educational games (no account, nothing sent;
    // docs/KIDS-GAMES-PLAN.md). /kids follows the site language,
    // /cm/jeux is French first. Game addresses: kids-games.ts.
    // -----------------------------------------------------
    {
        path: 'kids',
        data: { title: 'Zebron | Kids games', kidsArea: 'kids' },
        loadComponent: () => import('./features/kids/kids-home.component').then((m) => m.KidsHomeComponent),
    },
    {
        path: 'kids/:game',
        data: { title: 'Zebron | Kids games', kidsArea: 'kids' },
        loadComponent: () => import('./features/kids/kids-game.component').then((m) => m.KidsGameComponent),
    },
    {
        path: 'cm/jeux',
        data: { title: 'Zebron | Jeux', kidsArea: 'cm' },
        loadComponent: () => import('./features/kids/kids-home.component').then((m) => m.KidsHomeComponent),
    },
    {
        path: 'cm/jeux/:game',
        data: { title: 'Zebron | Jeux', kidsArea: 'cm' },
        loadComponent: () => import('./features/kids/kids-game.component').then((m) => m.KidsGameComponent),
    },
    { path: 'jeux', redirectTo: 'cm/jeux', pathMatch: 'full' },
    { path: 'games', redirectTo: 'kids', pathMatch: 'full' },
    { path: 'cameroon', redirectTo: 'cm', pathMatch: 'full' },
    // -----------------------------------------------------
    // ZEBRON STORIES: stories for children (no account, nothing
    // sent). /stories follows the site language, /cm/histoires is
    // French first. Staging only while storiesOpen() says so.
    // -----------------------------------------------------
    {
        path: 'stories',
        data: { title: 'Zebron | Kids stories', storiesArea: 'stories' },
        canMatch: [storiesOpen],
        loadComponent: () => import('./features/stories/stories-shelf.component').then((m) => m.StoriesShelfComponent),
    },
    {
        path: 'stories/:slug',
        data: { title: 'Zebron | Kids stories', storiesArea: 'stories' },
        canMatch: [storiesOpen],
        canActivate: [storyExists],
        loadComponent: () => import('./features/stories/story.component').then((m) => m.StoryComponent),
    },
    {
        path: 'cm/histoires',
        data: { title: 'Zebron | Kids stories', storiesArea: 'cm' },
        canMatch: [storiesOpen],
        loadComponent: () => import('./features/stories/stories-shelf.component').then((m) => m.StoriesShelfComponent),
    },
    {
        path: 'cm/histoires/:slug',
        data: { title: 'Zebron | Kids stories', storiesArea: 'cm' },
        canMatch: [storiesOpen],
        canActivate: [storyExists],
        loadComponent: () => import('./features/stories/story.component').then((m) => m.StoryComponent),
    },
    // -----------------------------------------------------
    // LOGIN
    // -----------------------------------------------------
    {
        path: 'login',
        data: {
            title: 'Zebron | Login',
        },
        loadComponent: () => import('./features/auth/pages/login/login.component').then((m) => m.LoginComponent),
    },
    // -----------------------------------------------------
    // REGISTRATION
    // -----------------------------------------------------
    {
        path: 'register',
        data: {
            title: 'Zebron | Register',
        },
        loadComponent: () => import('./features/auth/pages/register/register.component').then((m) => m.RegisterComponent),
    },
    // -----------------------------------------------------
    // ALL APPS (public directory of Zebron applications)
    // -----------------------------------------------------
    {
        path: 'apps',
        data: {
            title: 'Zebron | All apps',
        },
        loadComponent: () => import('./features/apps/pages/apps-directory.component').then((m) => m.AppsDirectoryComponent),
    },
    // -----------------------------------------------------
    // PRICES (published in Admin → Prices; until then, "being prepared")
    // -----------------------------------------------------
    {
        path: 'pricing',
        data: {
            title: 'Zebron prices',
        },
        resolve: {
            pricing: resolveWithPage(() => import('./features/pricing/pricing-page.component').then((m) => m.pricingResolver)),
        },
        loadComponent: () => import('./features/pricing/pricing-page.component').then((m) => m.PricingPageComponent),
    },
    // -----------------------------------------------------
    // BLOG (public; Zebron admins write and manage)
    // -----------------------------------------------------
    {
        path: 'blog',
        canActivate: [featureGuard],
        data: {
            featureKey: 'blog',
            blogSection: 'public',
            title: 'Zebron | Blog',
            header: 'Zebron Blog',
        },
        children: [
            {
                path: '',
                pathMatch: 'full',
                data: { blogPreloaded: true },
                resolve: { blogFeed: resolveWithPage(() => import('./features/blog/pages/blog-feed.component').then((m) => m.publicBlogFeedResolver)) },
                loadComponent: () => import('./features/blog/pages/blog-feed.component').then((m) => m.BlogFeedComponent),
            },
            {
                path: 'manage',
                canActivate: [adminGuard],
                loadComponent: () => import('./features/blog/pages/blog-manage.component').then((m) => m.BlogManageComponent),
            },
            {
                path: 'write',
                canActivate: [adminGuard],
                loadComponent: () => import('./features/blog/pages/blog-editor.component').then((m) => m.BlogEditorComponent),
            },
            {
                path: 'write/:postId',
                canActivate: [adminGuard],
                loadComponent: () => import('./features/blog/pages/blog-editor.component').then((m) => m.BlogEditorComponent),
            },
            {
                path: ':postId',
                data: { blogPreloaded: true },
                resolve: { blogPost: resolveWithPage(() => import('./features/blog/pages/blog-post.component').then((m) => m.publicBlogPostResolver)) },
                loadComponent: () => import('./features/blog/pages/blog-post.component').then((m) => m.BlogPostComponent),
            },
        ],
    },
    // -----------------------------------------------------
    // COURSES (Zebron courses; anyone can browse, sign in to learn)
    // -----------------------------------------------------
    {
        path: 'courses',
        canActivate: [featureGuard],
        data: {
            featureKey: 'courses',
            title: 'Zebron | Courses',
        },
        children: [
            {
                path: '',
                pathMatch: 'full',
                loadComponent: () => import('./features/courses/pages/my-learning.component').then((m) => m.MyLearningComponent),
            },
            {
                // Zebron Coding Lab: projects and exercises (lessons run code in place).
                path: 'coding-lab',
                canActivate: [authGuard],
                data: { title: 'Zebron | Coding Lab' },
                loadComponent: () => import('./features/coding-lab/coding-lab-page.component').then((m) => m.CodingLabPageComponent),
            },
            {
                // My documents: read your own PDF, EPUB, Word, text and markdown files (features/documents).
                path: 'documents',
                canActivate: [authGuard],
                data: { title: 'Zebron | My documents' },
                loadComponent: () => import('./features/documents/my-documents.component').then((m) => m.MyDocumentsComponent),
            },
            {
                path: 'documents/:documentId',
                canActivate: [authGuard],
                canDeactivate: [leaveDocumentReaderGuard],
                data: { title: 'Zebron | Reading' },
                loadComponent: () => import('./features/documents/document-reader.component').then((m) => m.DocumentReaderComponent),
            },
            {
                path: 'catalog',
                data: { title: 'Zebron | Course catalog' },
                resolve: { catalog: resolveWithPage(() => import('./features/courses/pages/course-catalog.component').then((m) => m.publicCourseCatalogResolver)) },
                loadComponent: () => import('./features/courses/pages/course-catalog.component').then((m) => m.CourseCatalogComponent),
            },
            {
                path: 'certificates',
                data: { title: 'Zebron | Certificates' },
                loadComponent: () => import('./features/courses/pages/my-certificates.component').then((m) => m.MyCertificatesComponent),
            },
            {
                path: 'certifications',
                data: { title: 'Zebron | Certifications' },
                loadComponent: () => import('./features/courses/pages/certification-list.component').then((m) => m.CertificationListComponent),
            },
            {
                path: 'certifications/:certificationKey',
                data: { title: 'Zebron | Certification' },
                loadComponent: () => import('./features/courses/pages/certification-detail.component').then((m) => m.CertificationDetailComponent),
            },
            {
                path: 'certifications/:certificationKey/exam',
                canActivate: [authGuard],
                data: { title: 'Zebron | Certification exam' },
                loadComponent: () => import('./features/courses/pages/certification-exam.component').then((m) => m.CertificationExamComponent),
            },
            // Career paths (features/careers): career → skills → roadmap → courses → projects → credentials → jobs.
            {
                path: 'careers',
                data: { title: 'Zebron | Career paths' },
                loadComponent: () => import('./features/careers/pages/career-paths.component').then((m) => m.CareerPathsComponent),
            },
            {
                path: 'careers/manage',
                canActivate: [adminGuard],
                data: { title: 'Zebron | Manage career paths' },
                loadComponent: () => import('./features/careers/pages/career-path-manage.component').then((m) => m.CareerPathManageComponent),
            },
            {
                path: 'careers/:pathId',
                data: { title: 'Zebron | Career path' },
                loadComponent: () => import('./features/careers/pages/career-path-detail.component').then((m) => m.CareerPathDetailComponent),
            },
            {
                path: 'manage',
                canActivate: [adminGuard],
                loadComponent: () => import('./features/courses/builder/course-manage.component').then((m) => m.CourseManageComponent),
            },
            {
                path: 'manage/:courseId',
                canActivate: [adminGuard],
                canDeactivate: [leaveCourseBuilderGuard],
                loadComponent: () => import('./features/courses/builder/course-builder.component').then((m) => m.CourseBuilderComponent),
            },
            {
                path: ':courseId',
                resolve: { course: resolveWithPage(() => import('./features/courses/pages/course-page.component').then((m) => m.publicCourseResolver)) },
                loadComponent: () => import('./features/courses/pages/course-page.component').then((m) => m.CoursePageComponent),
            },
            {
                path: ':courseId/lessons/:lessonId',
                canActivate: [authGuard],
                loadComponent: () => import('./features/courses/pages/lesson-player.component').then((m) => m.LessonPlayerComponent),
            },
            {
                path: ':courseId/summary',
                canActivate: [authGuard],
                loadComponent: () => import('./features/courses/pages/course-summary.component').then((m) => m.CourseSummaryComponent),
            },
            {
                // Review the course's Quick Check questions as spaced-repetition flashcards.
                path: ':courseId/flashcards',
                canActivate: [authGuard],
                data: { title: 'Zebron | Flashcards' },
                loadComponent: () => import('./features/courses/flashcards/course-flashcards.component').then((m) => m.CourseFlashcardsComponent),
            },
            {
                path: ':courseId/exam',
                canActivate: [authGuard],
                loadComponent: () => import('./features/courses/pages/course-exam.component').then((m) => m.CourseExamComponent),
            },
            {
                path: ':courseId/certificate',
                canActivate: [authGuard],
                loadComponent: () => import('./features/courses/pages/course-certificate.component').then((m) => m.CourseCertificateComponent),
            },
        ],
    },
    // -----------------------------------------------------
    // CERTIFICATE CHECK (public)
    // -----------------------------------------------------
    {
        path: 'verify',
        data: { title: 'Zebron | Check a certificate' },
        loadComponent: () => import('./features/courses/pages/certificate-verify.component').then((m) => m.CertificateVerifyComponent),
    },
    {
        path: 'verify/:code',
        data: { title: 'Zebron | Check a certificate' },
        loadComponent: () => import('./features/courses/pages/certificate-verify.component').then((m) => m.CertificateVerifyComponent),
    },
    // -----------------------------------------------------
    // PUBLIC KNOWLEDGE CENTER
    // -----------------------------------------------------
    {
        path: 'knowledge',
        data: {
            title: 'Zebron | Knowledge Center',
        },
        loadComponent: () => import('./features/knowledge/public-knowledge.component').then((m) => m.PublicKnowledgeComponent),
    },
    {
        path: 'knowledge/:articleId',
        data: {
            title: 'Zebron | Knowledge Center',
            header: 'Knowledge Center',
        },
        loadComponent: () => import('./features/knowledge/public-knowledge-article.component').then((m) => m.PublicKnowledgeArticleComponent),
    },
    // -----------------------------------------------------
    // RESOURCES
    // -----------------------------------------------------
    {
        path: 'resources',
        canActivate: [featureGuard],
        data: {
            featureKey: 'resources',
            title: 'Find the help you need',
            header: 'Resources',
        },
        resolve: {
            firstView: resolveWithPage(() => import('./features/resources/pages/resource-list/resource-list.component').then((m) => m.directoryFirstViewResolver)),
        },
        loadComponent: () => import('./features/resources/pages/resource-list/resource-list.component').then((m) => m.ResourceListComponent),
    },
    {
        path: 'bootcamps',
        canActivate: [featureGuard],
        data: {
            featureKey: 'resources',
            title: 'Zebron | Bootcamps',
            header: 'Bootcamps',
        },
        resolve: {
            bootcamps: resolveWithPage(() => import('./features/bootcamps/bootcamp-directory.component').then((m) => m.bootcampDirectoryResolver)),
        },
        loadComponent: () => import('./features/bootcamps/bootcamp-directory.component').then((m) => m.BootcampDirectoryComponent),
    },
    {
        path: 'resources/:slug',
        canActivate: [featureGuard],
        data: {
            featureKey: 'resources',
            title: 'Zebron | Resources',
        },
        resolve: {
            resource: resolveWithPage(() => import('./features/resources/pages/resource-detail/resource-detail.component').then((m) => m.resourceResolver)),
        },
        loadComponent: () => import('./features/resources/pages/resource-detail/resource-detail.component').then((m) => m.ResourceDetailComponent),
    },
    // -----------------------------------------------------
    // RESOURCE FINDER (removed)
    // -----------------------------------------------------
    // The finder pages (/find, /find/job) only led to the job board and
    // career paths. Old links go straight there, keeping any search.
    {
        path: 'find',
        pathMatch: 'full',
        redirectTo: '/jobs',
    },
    {
        path: 'find/job',
        pathMatch: 'full',
        redirectTo: ({ queryParams }) => inject(Router).createUrlTree(['/jobs'], { queryParams: legacyJobSearch(queryParams) }),
    },
    {
        // Old results page: now the job board at /jobs, with the same search.
        path: 'find/job/results',
        redirectTo: ({ queryParams }) => inject(Router).createUrlTree(['/jobs'], { queryParams: legacyJobSearch(queryParams) }),
    },
    // -----------------------------------------------------
    // TRAINING FINDER (removed)
    // -----------------------------------------------------
    // The training finder never had results; Career paths replaced it.
    // Old links and bookmarks go to Career paths.
    {
        path: 'find/training',
        pathMatch: 'full',
        redirectTo: '/courses/careers',
    },
    {
        path: 'find/training/results',
        redirectTo: '/courses/careers',
    },
    // -----------------------------------------------------
    // JOB DETAILS
    // -----------------------------------------------------
    {
        path: 'jobs',
        pathMatch: 'full',
        data: {
            title: 'Zebron | Job board',
            header: 'Job board',
        },
        resolve: {
            firstView: resolveWithPage(() => import('./features/jobs/pages/job-board/job-board.component').then((m) => m.jobBoardFirstViewResolver)),
        },
        loadComponent: () => import('./features/jobs/pages/job-board/job-board.component').then((m) => m.JobBoardComponent),
    },
    {
        path: 'jobs/my',
        data: {
            title: 'Zebron | My jobs',
            header: 'My jobs',
        },
        loadComponent: () => import('./features/jobs/pages/my-jobs/my-jobs.component').then((m) => m.MyJobsComponent),
    },
    {
        // My applications: the signed-in person's applications and interviews.
        path: 'jobs/applications',
        canActivate: [authGuard],
        data: { title: 'Zebron | My applications', header: 'My jobs' },
        loadComponent: () => import('./features/jobs/pages/my-applications/my-applications.component').then((m) => m.MyApplicationsComponent),
    },
    {
        // My employment: the signed-in person's employee records, contract and onboarding checklist (ZEB-PLT-ARC-004 phase 2).
        path: 'jobs/employment',
        canActivate: [authGuard],
        data: { title: 'Zebron | My employment', header: 'My jobs' },
        loadComponent: () => import('./features/jobs/pages/my-employment/my-employment.component').then((m) => m.MyEmploymentComponent),
    },
    {
        // Apply on Zebron: CV and cover letter for jobs with applyOnZebron (signed-in people; the page asks to sign in).
        path: 'jobs/:id/apply',
        data: { title: 'Zebron | Apply for a job', header: 'Job board' },
        loadComponent: () => import('./features/jobs/pages/job-apply/job-apply.component').then((m) => m.JobApplyComponent),
    },
    {
        path: 'jobs/:id',
        data: {
            title: 'Zebron | Job detail',
            header: 'Job board',
        },
        // Loaded before rendering, so the server-rendered page has the job (Google job listings).
        resolve: {
            job: resolveWithPage(() => import('./features/jobs/pages/job-detail/job-detail.component').then((m) => m.jobResolver)),
        },
        loadComponent: () => import('./features/jobs/pages/job-detail/job-detail.component').then((m) => m.JobDetailComponent),
    },
    // -----------------------------------------------------
    // COMPANY PAGES (network plan phase 2a)
    // -----------------------------------------------------
    {
        path: 'companies',
        pathMatch: 'full',
        data: { title: 'Zebron | Companies', header: 'Companies' },
        loadComponent: () => import('./features/companies/companies.component').then((m) => m.CompaniesComponent),
    },
    {
        // Company jobs (network plan 2e): owners and administrators post and manage their jobs.
        path: 'companies/:key/jobs',
        canActivate: [authGuard],
        data: { title: 'Zebron | Manage jobs', header: 'Companies' },
        loadComponent: () => import('./features/companies/company-jobs.component').then((m) => m.CompanyJobsComponent),
    },
    {
        path: 'companies/:key/jobs/applications',
        canActivate: [authGuard],
        data: { title: 'Zebron | Job applications', header: 'Companies' },
        loadComponent: () => import('./features/companies/company-job-applications.component').then((m) => m.CompanyJobApplicationsComponent),
    },
    {
        // Employee records (ZEB-PLT-ARC-004): owners, administrators and managers.
        path: 'companies/:key/employees',
        canActivate: [authGuard],
        data: { title: 'Zebron | Employees', header: 'Companies' },
        loadComponent: () => import('./features/companies/company-employees.component').then((m) => m.CompanyEmployeesComponent),
    },
    {
        path: 'companies/:key/jobs/new',
        canActivate: [authGuard],
        data: { title: 'Zebron | Post a job', header: 'Companies' },
        loadComponent: () => import('./features/companies/company-job-form.component').then((m) => m.CompanyJobFormComponent),
    },
    {
        path: 'companies/:key/jobs/:jobId',
        canActivate: [authGuard],
        data: { title: 'Zebron | Edit job', header: 'Companies' },
        loadComponent: () => import('./features/companies/company-job-form.component').then((m) => m.CompanyJobFormComponent),
    },
    {
        path: 'companies/:key',
        data: { title: 'Zebron | Company', header: 'Companies' },
        loadComponent: () => import('./features/companies/company-page.component').then((m) => m.CompanyPageComponent),
    },
    // -----------------------------------------------------
    // SERVICES MARKETPLACE (network plan phase 3a)
    // -----------------------------------------------------
    {
        path: 'services',
        pathMatch: 'full',
        data: { title: 'Zebron | Services', header: 'Services' },
        loadComponent: () => import('./features/services/services.component').then((m) => m.ServicesComponent),
    },
    {
        path: 'services/mine',
        canActivate: [authGuard],
        data: { title: 'Zebron | My services', header: 'Services' },
        loadComponent: () => import('./features/services/my-services.component').then((m) => m.MyServicesComponent),
    },
    {
        path: 'services/new',
        canActivate: [authGuard],
        data: { title: 'Zebron | Offer a service', header: 'Services' },
        loadComponent: () => import('./features/services/service-form.component').then((m) => m.ServiceFormComponent),
    },
    {
        path: 'services/:id/edit',
        canActivate: [authGuard],
        data: { title: 'Zebron | Edit service', header: 'Services' },
        loadComponent: () => import('./features/services/service-form.component').then((m) => m.ServiceFormComponent),
    },
    {
        path: 'services/:id',
        data: { title: 'Zebron | Service', header: 'Services' },
        loadComponent: () => import('./features/services/service-detail.component').then((m) => m.ServiceDetailComponent),
    },
    // -----------------------------------------------------
    // REWARDS (RondConnect campaign; points worked out by functions/src/rewards.ts)
    // -----------------------------------------------------
    {
        path: 'rewards',
        pathMatch: 'full',
        data: { title: 'Zebron | Rewards', header: 'Rewards' },
        loadComponent: () => import('./features/rewards/rewards-page.component').then((m) => m.RewardsPageComponent),
    },
    {
        path: 'rewards/me',
        canActivate: [authGuard],
        data: { title: 'Zebron | My points', header: 'Rewards' },
        loadComponent: () => import('./features/rewards/my-points.component').then((m) => m.MyPointsComponent),
    },
    // -----------------------------------------------------
    // MARKET (network plan phase 6a): goods, contact through Messages
    // -----------------------------------------------------
    {
        path: 'market',
        pathMatch: 'full',
        data: { title: 'Zebron | Market', header: 'Market' },
        loadComponent: () => import('./features/market/market.component').then((m) => m.MarketComponent),
    },
    // -----------------------------------------------------
    // SHOP ORDERS (ZEB-PLT-ARC-012): not on zebron.org yet, so these pages do not exist there.
    // -----------------------------------------------------
    {
        path: 'shop/:address',
        canMatch: [() => shopOrdersOpen()],
        data: { title: 'Zebron | Shop' },
        loadComponent: () => import('./features/shop-orders/shop-page.component').then((m) => m.ShopPageComponent),
    },
    {
        path: 'orders',
        pathMatch: 'full',
        canMatch: [() => shopOrdersOpen()],
        canActivate: [authGuard],
        data: { title: 'Zebron | My orders' },
        loadComponent: () => import('./features/shop-orders/my-orders.component').then((m) => m.MyOrdersComponent),
    },
    {
        path: 'orders/:orderId',
        canMatch: [() => shopOrdersOpen()],
        canActivate: [authGuard],
        data: { title: 'Zebron | My orders' },
        loadComponent: () => import('./features/shop-orders/order.component').then((m) => m.OrderComponent),
    },
    {
        path: 'market/sell',
        canActivate: [authGuard],
        data: { title: 'Zebron | Sell on Market', header: 'Market' },
        loadComponent: () => import('./features/market/market-sell.component').then((m) => m.MarketSellComponent),
    },
    {
        path: 'market/mine',
        canActivate: [authGuard],
        data: { title: 'Zebron | My items', header: 'Market' },
        loadComponent: () => import('./features/market/market-mine.component').then((m) => m.MarketMineComponent),
    },
    {
        path: 'market/saved',
        canActivate: [authGuard],
        data: { title: 'Zebron | Saved items', header: 'Market' },
        loadComponent: () => import('./features/market/market-saved.component').then((m) => m.MarketSavedComponent),
    },
    {
        path: 'market/:id/edit',
        canActivate: [authGuard],
        data: { title: 'Zebron | Edit item', header: 'Market' },
        loadComponent: () => import('./features/market/market-sell.component').then((m) => m.MarketSellComponent),
    },
    {
        path: 'market/seller/:sellerId',
        data: { title: 'Zebron | Market seller', header: 'Market' },
        loadComponent: () => import('./features/market/market-shop.component').then((m) => m.MarketShopComponent),
    },
    {
        path: 'market/company/:slug',
        data: { title: 'Zebron | Market seller', header: 'Market' },
        loadComponent: () => import('./features/market/market-shop.component').then((m) => m.MarketShopComponent),
    },
    {
        path: 'market/:id',
        data: { title: 'Zebron | Market', header: 'Market' },
        loadComponent: () => import('./features/market/market-item.component').then((m) => m.MarketItemComponent),
    },
    // -----------------------------------------------------
    // CONTACT
    // -----------------------------------------------------
    {
        path: 'contact',
        data: {
            title: 'Contact Us',
        },
        loadComponent: () => import('./features/contact/pages/contact/contact').then((m) => m.ContactComponent),
    },
    // -----------------------------------------------------
    // DONATIONS
    // -----------------------------------------------------
    {
        path: 'donate',
        data: {
            title: 'Help us make resources easier to find',
        },
        loadComponent: () => import('./features/donate/pages/donate/donate.component').then((m) => m.DonateComponent),
    },
    // Where Stripe Checkout sends the donor back (createDonationCheckout).
    {
        path: 'donate/success',
        data: { title: 'Thank you', outcome: 'success' },
        loadComponent: () => import('./features/donate/pages/donate-result/donate-result.component').then((m) => m.DonateResultComponent),
    },
    {
        path: 'donate/cancel',
        data: { title: 'Donation cancelled', outcome: 'cancel' },
        loadComponent: () => import('./features/donate/pages/donate-result/donate-result.component').then((m) => m.DonateResultComponent),
    },
    // -----------------------------------------------------
    // ABOUT
    // -----------------------------------------------------
    {
        path: 'about',
        data: {
            title: 'About Zebron',
        },
        loadComponent: () =>
            import('./features/about/pages/about/about.component').then((m) => m.AboutComponent),
    },
    // -----------------------------------------------------
    // SITE SEARCH: everything public (home page search opens it)
    // -----------------------------------------------------
    {
        path: 'search',
        data: {
            title: 'Zebron | Search',
            header: 'Search',
        },
        loadComponent: () => import('./features/search/site-search.component').then((m) => m.SiteSearchComponent),
    },
    // -----------------------------------------------------
    // TAX & PAY CALCULATOR
    // -----------------------------------------------------
    {
        path: 'tax-calculator',
        data: {
            title: 'Zebron | Tax & Pay Calculator',
        },
        loadComponent: () => import('./features/tax-pay-calculator/pages/tax-pay-calculator/tax-pay-calculator.component').then((m) => m.TaxPayCalculatorComponent),
    },
    // -----------------------------------------------------
    // APPOINTMENTS: a business's public booking page and the
    // guest's own booking (private link from their email).
    // Shown without Zebron's footer and assistant; Zebron's header
    // only for people signed in (app.ts).
    // -----------------------------------------------------
    {
        path: 'book/:slug',
        canActivate: [featureGuard],
        data: {
            title: 'Book an appointment',
            featureKey: 'appointments',
        },
        loadComponent: () => import('./features/appointments/booking/booking-page.component').then((m) => m.BookingPageComponent),
    },
    {
        path: 'book/:slug/manage/:appointmentId',
        canActivate: [featureGuard],
        data: {
            title: 'Your appointment',
            featureKey: 'appointments',
        },
        loadComponent: () => import('./features/appointments/booking/booking-manage.component').then((m) => m.BookingManageComponent),
    },
    // -----------------------------------------------------
    // POLICIES AND HELP (linked from the footer)
    // -----------------------------------------------------
    {
        path: 'privacy',
        data: { title: 'Privacy Policy' },
        loadComponent: () => import('./features/privacy/pages/privacy/privacy.component').then((m) => m.PrivacyComponent),
    },
    {
        path: 'terms',
        data: { title: 'Terms of Use' },
        loadComponent: () => import('./features/terms/pages/terms/terms.component').then((m) => m.TermsComponent),
    },
    {
        // "Accept to continue": required policies (ZEB-GOV-POL-001). No guard:
        // the guards send people here, and it handles signed-out visitors.
        path: 'policies/accept',
        data: { title: 'Accept to continue' },
        loadComponent: () => import('./features/policies/accept-policies.component').then((m) => m.AcceptPoliciesComponent),
    },
    {
        path: 'faq',
        data: { title: 'Frequently Asked Questions' },
        loadComponent: () => import('./features/faq/pages/faq/faq.component').then((m) => m.FaqComponent),
    },
    {
        path: 'accessibility',
        data: { title: 'Accessibility' },
        loadComponent: () => import('./features/accessibility/pages/accessibility/accessibility.component').then((m) => m.AccessibilityComponent),
    },
    // =====================================================
    // AUTHENTICATED USER
    // =====================================================
    // -----------------------------------------------------
    // USER PROFILE
    // -----------------------------------------------------
    // -----------------------------------------------------
    // HELP & SUPPORT (public form; tickets need sign-in)
    // -----------------------------------------------------
    {
        path: 'support',
        data: {
            title: 'Zebron | Help & Support',
        },
        loadComponent: () => import('./features/support/pages/support-home.component').then((m) => m.SupportHomeComponent),
    },
    {
        path: 'support/tickets/:ticketId',
        canActivate: [authGuard],
        data: {
            title: 'Zebron | Support Ticket',
            header: 'Help & Support',
        },
        loadComponent: () => import('./features/support/pages/support-ticket.component').then((m) => m.SupportTicketComponent),
    },
    // -----------------------------------------------------
    // NOTIFICATIONS (RondConnect and learning; features/notifications)
    // -----------------------------------------------------
    {
        path: 'notifications',
        canActivate: [authGuard],
        data: {
            title: 'Zebron | Notifications',
        },
        loadComponent: () => import('./features/notifications/notifications.component').then((m) => m.NotificationsComponent),
    },
    {
        path: 'profile',
        canActivate: [authGuard],
        data: {
            title: 'Zebron | Profile',
        },
        loadComponent: () => import('./features/profile/pages/user-profile/user-profile').then((m) => m.UserProfileComponent),
    },
    // -----------------------------------------------------
    // RESOURCE SUBMISSION
    // -----------------------------------------------------
    {
        path: 'submit',
        canActivate: [authGuard, featureGuard],
        data: {
            featureKey: 'resources',
            title: 'Submit a resource',
            header: 'Resources',
        },
        loadComponent: () => import('./features/submissions/pages/submit-resource/submit-resource.component').then((m) => m.SubmitResourceComponent),
    },
    // ============================================================
    // ORGANIZATION APPLICATION
    // ============================================================
    {
        path: 'organizations/apply',
        canActivate: [authGuard],
        data: {
            title: 'Organization Application',
            header: 'For organizations',
        },
        loadComponent: () => import('./features/organizations/application/organization-application-form.component').then((m) => m.OrganizationApplicationFormComponent),
    },
    {
        path: 'organizations/apply/:id',
        canActivate: [authGuard],
        data: {
            title: 'Edit Organization Application',
            header: 'For organizations',
        },
        loadComponent: () => import('./features/organizations/application/organization-application-form.component').then((m) => m.OrganizationApplicationFormComponent),
    },
    {
        path: 'organizations/application/:id',
        canActivate: [authGuard],
        data: {
            title: 'Organization Application Status',
            header: 'For organizations',
        },
        loadComponent: () => import('./features/organizations/application/organization-application-status.component').then((m) => m.OrganizationApplicationStatusComponent),
    },
    // ============================================================
    // ADMIN — ORGANIZATION APPLICATIONS
    // ============================================================
    {
        path: 'admin/support',
        canActivate: [adminGuard],
        data: {
            title: 'Admin | Support',
        },
        loadComponent: () => import('./features/admin/pages/support/support-queue.component').then((m) => m.SupportQueueComponent),
    },
    {
        path: 'admin/services',
        canActivate: [adminGuard],
        data: { title: 'Admin | Services' },
        loadComponent: () => import('./features/admin/pages/services/service-admin.component').then((m) => m.ServiceAdminComponent),
    },
    {
        path: 'admin/market',
        canActivate: [adminGuard],
        data: { title: 'Admin | Market' },
        loadComponent: () => import('./features/admin/pages/market/market-admin.component').then((m) => m.MarketAdminComponent),
    },
    {
        path: 'admin/rewards',
        canActivate: [adminGuard],
        data: { title: 'Admin | Rewards' },
        loadComponent: () => import('./features/admin/pages/rewards/rewards-admin.component').then((m) => m.RewardsAdminComponent),
    },
    {
        path: 'admin/quiz',
        pathMatch: 'full',
        canActivate: [adminGuard],
        data: { title: 'Admin | Pick a Number' },
        loadComponent: () => import('./features/admin/pages/quiz/quiz-admin.component').then((m) => m.QuizAdminComponent),
    },
    {
        path: 'admin/risk-it',
        canActivate: [adminGuard],
        data: { title: 'Admin | Risk It or Keep It' },
        loadComponent: () => import('./features/admin/pages/ladder/ladder-admin.component').then((m) => m.LadderAdminComponent),
    },
    {
        path: 'admin/quiz/:weekId',
        canActivate: [adminGuard],
        data: { title: 'Admin | Quiz' },
        loadComponent: () => import('./features/admin/pages/quiz/quiz-admin-week.component').then((m) => m.QuizAdminWeekComponent),
    },
    {
        path: 'admin/groups',
        canActivate: [adminGuard],
        data: { title: 'Admin | Groups' },
        loadComponent: () => import('./features/admin/pages/groups/group-admin.component').then((m) => m.GroupAdminComponent),
    },
    {
        path: 'admin/reviews',
        canActivate: [adminGuard],
        data: {
            title: 'Admin | Reviews',
        },
        loadComponent: () => import('./features/admin/pages/reviews/review-admin.component').then((m) => m.ReviewAdminComponent),
    },
    {
        path: 'admin/organizations/requests',
        canActivate: [adminGuard],
        data: {
            title: 'Admin | Partner Requests',
        },
        loadComponent: () => import('./features/admin/pages/organizations/organization-service-requests.component').then((m) => m.OrganizationServiceRequestsComponent),
    },
    {
        path: 'admin/organizations/applications',
        canActivate: [adminGuard],
        data: {
            title: 'Organization Applications',
        },
        loadComponent: () => import('./features/admin/pages/organizations/organization-application-admin.component').then((m) => m.OrganizationApplicationAdminComponent),
    },
    {
        path: 'partner/org/:organizationId/onboarding',
        canActivate: [
            authGuard,
            partnerOrganizationGuard,
        ],
        data: {
            title: 'Partner | Organization Onboarding',
            organizationAdminOnly: true,
        },
        loadComponent: () => import('./features/partner/pages/partner-onboarding/partner-onboarding.component').then((m) => m.PartnerOnboardingComponent),
    },
    {
        path: 'organization/invitations/accept',
        data: {
            title: 'Zebron | Accept Organization Invitation',
        },
        loadComponent: () => import('./features/partner/pages/organization-invitation-acceptance/organization-invitation-acceptance.component').then((m) => m.OrganizationInvitationAcceptanceComponent),
    },
    {
        path: 'partner/org/:organizationId/settings',
        canActivate: [
            authGuard,
            partnerOrganizationGuard,
            partnerRoleGuard,
        ],
        data: {
            title: 'Partner | Organization Management',
            organizationHeader: true,
            minimumOrganizationRole: 'org_manager',
        },
        loadComponent: () => import('./features/partner/pages/organization-management/organization-management.component').then((m) => m.OrganizationManagementComponent),
    },
    {
        path: 'partner/org/:organizationId/members/:userId',
        canActivate: [
            authGuard,
            partnerOrganizationGuard,
            partnerRoleGuard,
        ],
        data: {
            title: 'Partner | Member Profile',
            organizationHeader: true,
            minimumOrganizationRole: 'org_manager',
        },
        loadComponent: () => import('./features/partner/pages/member-profile/member-profile.component').then((m) => m.MemberProfileComponent),
    },
    {
        path: 'partner/org/:organizationId/mailbox',
        canActivate: [
            authGuard,
            partnerOrganizationGuard,
            partnerRoleGuard,
            // On-demand application: the organization must have requested it.
            applicationAccessGuard,
        ],
        data: {
            applicationId: 'mailbox',
            title: 'Partner | Mailbox',
            organizationHeader: true,
            // Staff can open the departmental mailboxes they are assigned to;
            // the page shows each person only the mailboxes they may use.
            minimumOrganizationRole: 'org_staff',
        },
        loadComponent: () => import('./features/partner/mailbox/organization-mailbox.component').then((m) => m.OrganizationMailboxComponent),
    },
    {
        path: 'partner/org/:organizationId/support',
        canActivate: [
            authGuard,
            partnerOrganizationGuard,
            partnerRoleGuard,
        ],
        data: {
            title: 'Partner | Support Tickets',
            organizationHeader: true,
            minimumOrganizationRole: 'org_manager',
        },
        loadComponent: () => import('./features/support/pages/organization-support.component').then((m) => m.OrganizationSupportComponent),
    },
    {
        path: 'partner/org/:organizationId/contract',
        canActivate: [
            authGuard,
            partnerOrganizationGuard,
            partnerRoleGuard,
        ],
        data: {
            title: 'Partner | Contract & Billing',
            organizationHeader: true,
            minimumOrganizationRole: 'org_manager',
        },
        loadComponent: () => import('./features/partner/contract/organization-contract.component').then((m) => m.OrganizationContractComponent),
    },
    // =====================================================
    // COMMUNITY
    // =====================================================
    // -----------------------------------------------------
    // COMMUNITY HOME
    // -----------------------------------------------------
    {
        path: 'community',
        canActivate: [authGuard, featureGuard, policyGuard('rondconnect')],
        data: {
            featureKey: 'community',
            title: 'Zebron | RondConnect',
        },
        loadComponent: () => import('./features/community/pages/community-home/community-home.component').then((m) => m.CommunityHomeComponent),
    },
    // -----------------------------------------------------
    // COMMUNITY USER PROFILE
    // -----------------------------------------------------
    {
        // The signed-in member's professional profile (docs/PROFESSIONAL-NETWORK-PLAN.md, 1a).
        path: 'community/profile/edit',
        canActivate: [authGuard, featureGuard, policyGuard('rondconnect')],
        data: {
            featureKey: 'community',
            title: 'Zebron | Professional profile',
        },
        loadComponent: () => import('./features/community/pages/professional-profile-editor/professional-profile-editor.component').then((m) => m.ProfessionalProfileEditorComponent),
    },
    {
        path: 'community/users/:userId',
        canActivate: [authGuard, featureGuard, policyGuard('rondconnect')],
        data: {
            featureKey: 'community',
            title: 'Zebron | RondConnect member',
        },
        loadComponent: () => import('./features/community/pages/community-user-profile/community-user-profile.component').then((m) => m.CommunityUserProfileComponent),
    },
    // -----------------------------------------------------
    // COMMUNITY POST
    // -----------------------------------------------------
    {
        path: 'community/post/:postId',
        canActivate: [authGuard, featureGuard, policyGuard('rondconnect')],
        data: {
            featureKey: 'community',
            title: 'Zebron | RondConnect post',
        },
        loadComponent: () => import('./features/community/pages/community-post-detail/community-post-detail.component').then((m) => m.CommunityPostDetailComponent),
    },
    {
        path: 'partner/org/:organizationId/community/post/:postId',
        canActivate: [
            authGuard,
            partnerOrganizationGuard,
            applicationAccessGuard,
        ],
        data: {
            applicationId: 'community',
            title: 'Partner | Community Post',
        },
        loadComponent: () => import('./features/community/pages/community-post-detail/community-post-detail.component').then((m) => m.CommunityPostDetailComponent),
    },
    // -----------------------------------------------------
    // PEOPLE DIRECTORY (network plan step 1c; signed-in members)
    // -----------------------------------------------------
    {
        path: 'community/people',
        canActivate: [authGuard, featureGuard, policyGuard('rondconnect')],
        data: {
            featureKey: 'community',
            title: 'Zebron | People',
            header: 'RondConnect',
        },
        loadComponent: () => import('./features/community/pages/community-people/community-people.component').then((m) => m.CommunityPeopleComponent),
    },
    { path: 'community/members', redirectTo: '/community/people', pathMatch: 'full' },
    // Risk It or Keep It (ZEB-PLT-STR-003, section 5)
    {
        path: 'community/risk-it',
        canActivate: [authGuard, featureGuard, policyGuard('rondconnect')],
        data: {
            featureKey: 'community',
            title: 'Zebron | Risk It or Keep It',
            header: 'RondConnect',
        },
        loadComponent: () => import('./features/ladder/ladder.component').then((m) => m.LadderComponent),
    },
    // The quizzes (ZEB-PLT-STR-002, phase 1; ZEB-PLT-STR-003, 4.2): the one to play now, one by its address, or all of them
    {
        path: 'community/quiz/:weekId',
        canActivate: [authGuard, featureGuard, policyGuard('rondconnect')],
        data: {
            featureKey: 'community',
            title: 'Zebron | Quizzes',
            header: 'RondConnect',
        },
        loadComponent: () => import('./features/quiz/weekly-quiz.component').then((m) => m.WeeklyQuizComponent),
    },
    {
        path: 'community/quiz',
        canActivate: [authGuard, featureGuard, policyGuard('rondconnect')],
        data: {
            featureKey: 'community',
            title: 'Zebron | Quizzes',
            header: 'RondConnect',
        },
        loadComponent: () => import('./features/quiz/weekly-quiz.component').then((m) => m.WeeklyQuizComponent),
    },
    // -----------------------------------------------------
    // MY NETWORK: connections and invitations (signed-in members)
    // -----------------------------------------------------
    {
        path: 'community/network',
        canActivate: [authGuard, featureGuard, policyGuard('rondconnect')],
        data: {
            featureKey: 'community',
            title: 'Zebron | My network',
            header: 'RondConnect',
        },
        loadComponent: () => import('./features/community/pages/community-network/community-network.component').then((m) => m.CommunityNetworkComponent),
    },
    // -----------------------------------------------------
    // COMMUNITIES MEMBERS JOIN (network plan step 1d)
    // -----------------------------------------------------
    {
        path: 'community/communities',
        canActivate: [authGuard, featureGuard, policyGuard('rondconnect')],
        data: {
            featureKey: 'community',
            title: 'Zebron | Communities',
            header: 'RondConnect',
        },
        loadComponent: () => import('./features/community/pages/community-groups/community-groups.component').then((m) => m.CommunityGroupsComponent),
    },
    {
        // A community's page: the RondConnect page with its header and feed
        // (CommunityScopeService.communityId reads the id from the address).
        path: 'community/communities/:communityId',
        canActivate: [authGuard, featureGuard, policyGuard('rondconnect')],
        data: {
            featureKey: 'community',
            title: 'Zebron | Community',
        },
        loadComponent: () => import('./features/community/pages/community-home/community-home.component').then((m) => m.CommunityHomeComponent),
    },
    // -----------------------------------------------------
    // GROUPS MEMBERS MAKE (communities with kind "group")
    // -----------------------------------------------------
    {
        path: 'community/groups',
        canActivate: [authGuard, featureGuard, policyGuard('rondconnect')],
        data: {
            featureKey: 'community',
            title: 'Zebron | Groups',
            header: 'RondConnect',
        },
        loadComponent: () => import('./features/community/pages/member-groups/member-groups.component').then((m) => m.MemberGroupsComponent),
    },
    {
        // A group's page: the same page as a community's (?invite=code joins
        // a private group at once).
        path: 'community/groups/:communityId',
        canActivate: [authGuard, featureGuard, policyGuard('rondconnect')],
        data: {
            featureKey: 'community',
            title: 'Zebron | Group',
        },
        loadComponent: () => import('./features/community/pages/community-home/community-home.component').then((m) => m.CommunityHomeComponent),
    },
    {
        // The RondConnect Community Standards (ZEB-RCN-POL-001). Public, so
        // people can read them before accepting them.
        path: 'community/standards',
        data: { title: 'RondConnect Community Standards' },
        loadComponent: () => import('./features/community/pages/community-standards/community-standards.component').then((m) => m.CommunityStandardsComponent),
    },
    // -----------------------------------------------------
    // COMMUNITY NOTIFICATIONS
    // -----------------------------------------------------
    {
        // Old address (and phone notifications): the one Notifications page.
        path: 'community/notifications',
        redirectTo: '/notifications?tab=rondconnect',
    },
    // -----------------------------------------------------
    // COMMUNITY CHAT
    // -----------------------------------------------------
    {
        path: 'community/chat',
        canActivate: [authGuard, featureGuard, policyGuard('rondconnect')],
        data: {
            featureKey: 'community',
            title: 'Zebron | RondConnect chat',
            header: 'RondConnect',
        },
        loadComponent: () => import('./features/community/chat/pages/community-chat/community-chat.component').then((m) => m.CommunityChatComponent),
    },
    // =====================================================
    // TEST CENTER
    // =====================================================
    // -----------------------------------------------------
    // TEST CENTER HOME
    // -----------------------------------------------------
    {
        path: 'test-center',
        canActivate: [testCenterOrganizationGuard],
        data: {
            featureKey: 'test-center',
            title: 'Test Center',
        },
        loadComponent: () => import('./features/test-center/pages/test-center-home/test-center-home.component').then((m) => m.TestCenterHomeComponent),
    },
    // -----------------------------------------------------
    // TEST CENTER COURSES
    // -----------------------------------------------------
    // Old Test Center "courses" (quizzes by type): now the Courses catalog.
    {
        path: 'test-center/courses',
        pathMatch: 'full',
        redirectTo: '/courses/catalog',
    },
    // -----------------------------------------------------
    // TEST CENTER COURSE DETAIL
    // -----------------------------------------------------
    {
        path: 'test-center/courses/:slug',
        redirectTo: '/test-center/quiz-details/:slug',
    },
    // -----------------------------------------------------
    // TEST CENTER QUIZ LIST
    // -----------------------------------------------------
    {
        path: 'test-center/quizzes',
        canActivate: [featureGuard],
        data: {
            featureKey: 'test-center',
            title: 'Test Center | Quizzes',
            header: 'Test Center',
        },
        loadComponent: () => import('./features/test-center/pages/quiz/quiz-list.component').then((m) => m.QuizListComponent),
    },
    // -----------------------------------------------------
    // TEST CENTER SKILLS (Skill quizzes, grouped, with their courses)
    // -----------------------------------------------------
    {
        path: 'test-center/skills',
        canActivate: [featureGuard],
        data: {
            featureKey: 'test-center',
            title: 'Test Center | Skills',
            header: 'Test Center',
        },
        loadComponent: () => import('./features/test-center/pages/skills/skills-page.component').then((m) => m.SkillsPageComponent),
    },
    // -----------------------------------------------------
    // TEST CENTER QUIZ DETAILS
    // -----------------------------------------------------
    {
        path: 'test-center/quiz-details/:slug',
        canActivate: [featureGuard],
        data: {
            featureKey: 'test-center',
            title: 'Test Center | Quiz Details',
            header: 'Test Center',
        },
        loadComponent: () => import('./features/test-center/pages/quiz/quiz-details.component').then((m) => m.QuizDetailsComponent),
    },
    // -----------------------------------------------------
    // TEST CENTER SETUP
    // -----------------------------------------------------
    // Setup now happens on the quiz details page.
    {
        path: 'test-center/setup',
        pathMatch: 'full',
        redirectTo: '/test-center/quizzes',
    },
    // -----------------------------------------------------
    // TEST CENTER PRACTICE
    // -----------------------------------------------------
    {
        path: 'test-center/practice',
        canActivate: [featureGuard],
        data: {
            featureKey: 'test-center',
            title: 'Test Center | Practice',
            header: 'Test Center',
        },
        loadComponent: () => import('./features/test-center/pages/test-practice/test-practice.component').then((m) => m.TestPracticeComponent),
    },
    // -----------------------------------------------------
    // TEST CENTER RESULTS
    // -----------------------------------------------------
    {
        path: 'test-center/results',
        canActivate: [featureGuard],
        data: {
            featureKey: 'test-center',
            title: 'Test Center | Results',
            header: 'Test Center',
        },
        loadComponent: () => import('./features/test-center/pages/test-results/test-results.component').then((m) => m.TestResultsComponent),
    },
    // =====================================================
    // LEARNING
    // =====================================================
    // The Learning Lab mock-up became My learning in Courses.
    {
        path: 'learning',
        pathMatch: 'full',
        redirectTo: '/courses',
    },
    // =====================================================
    // PARTNER PORTAL
    // =====================================================
    // -----------------------------------------------------
    // ORGANIZATION SELECTOR
    // -----------------------------------------------------
    {
        path: 'partner',
        canActivate: [authGuard],
        data: {
            title: 'Partner | Organization Selection',
        },
        loadComponent: () => import('./features/partner/pages/partner-portal/partner-portal.component').then((m) => m.PartnerPortalComponent),
    },
    // -----------------------------------------------------
    // ORGANIZATION DASHBOARD
    // -----------------------------------------------------
    {
        path: 'partner/org/:organizationId/dashboard',
        canActivate: [
            authGuard,
            partnerOrganizationGuard,
        ],
        data: {
            title: 'Partner | Organization Dashboard',
        },
        loadComponent: () => import('./features/partner/pages/partner-admin/partner-admin.component').then((m) => m.PartnerAdminComponent),
    },
    // -----------------------------------------------------
    // ORGANIZATION COMMUNITY
    // -----------------------------------------------------
    {
        path: 'partner/org/:organizationId/community',
        canActivate: [
            authGuard,
            partnerOrganizationGuard,
            applicationAccessGuard,
        ],
        data: {
            applicationId: 'community',
            title: 'Partner | Community',
        },
        loadComponent: () => import('./features/community/pages/community-home/community-home.component').then((m) => m.CommunityHomeComponent),
    },
    {
        // Organization Messages: chats between members of this organization
        // (who may start chats: Message settings, organization admins).
        path: 'partner/org/:organizationId/community/chat',
        canActivate: [
            authGuard,
            partnerOrganizationGuard,
            applicationAccessGuard,
        ],
        data: {
            applicationId: 'community',
            title: 'Partner | Messages',
        },
        loadComponent: () => import('./features/community/chat/pages/community-chat/community-chat.component').then((m) => m.CommunityChatComponent),
    },
    {
        // Organization community topics: managers, admins and owners.
        path: 'partner/org/:organizationId/community/topics',
        canActivate: [
            authGuard,
            partnerOrganizationGuard,
            applicationAccessGuard,
            partnerRoleGuard,
        ],
        data: {
            applicationId: 'community',
            minimumOrganizationRole: 'org_manager',
            title: 'Partner | Community Topics',
        },
        loadComponent: () => import('./features/admin/pages/community/topics/community-topics-admin').then((m) => m.CommunityTopicsAdminComponent),
    },
    {
        // Organization community moderation: managers, admins and owners.
        path: 'partner/org/:organizationId/community/moderation',
        canActivate: [
            authGuard,
            partnerOrganizationGuard,
            applicationAccessGuard,
            partnerRoleGuard,
        ],
        data: {
            applicationId: 'community',
            minimumOrganizationRole: 'org_manager',
            title: 'Partner | Community Moderation',
            organizationHeader: true,
        },
        loadComponent: () => import('./features/community/pages/community-moderation/community-moderation.component').then((m) => m.CommunityModerationComponent),
    },
    // -----------------------------------------------------
    // ORGANIZATION TEST CENTER — LEARNER EXPERIENCE
    // -----------------------------------------------------
    {
        path: 'partner/org/:organizationId/learn/test-center',
        canActivate: [
            authGuard,
            partnerOrganizationGuard,
            applicationAccessGuard,
            featureGuard,
        ],
        data: {
            applicationId: 'test-center',
            featureKey: 'test-center',
            title: 'Learning | Test Center',
        },
        children: [
            {
                path: '',
                pathMatch: 'full',
                loadComponent: () => import('./features/test-center/pages/test-center-home/test-center-home.component').then((m) => m.TestCenterHomeComponent),
            },
            {
                path: 'courses',
                pathMatch: 'full',
                // The organization id belongs to the parent route, so read it from the URL.
                redirectTo: () => {
                    const url = inject(Router).getCurrentNavigation()?.extractedUrl.toString() ?? '';
                    const organizationId = /\/partner\/org\/([^/?#]+)/.exec(url)?.[1];
                    return organizationId ? `/partner/org/${organizationId}/courses/catalog` : '/courses/catalog';
                },
            },
            {
                path: 'courses/:slug',
                redirectTo: 'quiz-details/:slug',
            },
            {
                path: 'quizzes',
                loadComponent: () => import('./features/test-center/pages/quiz/quiz-list.component').then((m) => m.QuizListComponent),
            },
            {
                path: 'skills',
                loadComponent: () => import('./features/test-center/pages/skills/skills-page.component').then((m) => m.SkillsPageComponent),
            },
            {
                path: 'quiz-details/:slug',
                loadComponent: () => import('./features/test-center/pages/quiz/quiz-details.component').then((m) => m.QuizDetailsComponent),
            },
            {
                path: 'setup',
                pathMatch: 'full',
                redirectTo: 'quizzes',
            },
            {
                path: 'practice',
                loadComponent: () => import('./features/test-center/pages/test-practice/test-practice.component').then((m) => m.TestPracticeComponent),
            },
            {
                path: 'results',
                loadComponent: () => import('./features/test-center/pages/test-results/test-results.component').then((m) => m.TestResultsComponent),
            },
        ],
    },
    // -----------------------------------------------------
    // ORGANIZATION TEST CENTER
    // -----------------------------------------------------
    {
        path: 'partner/org/:organizationId/test-center',
        canActivate: [
            authGuard,
            partnerOrganizationGuard,
            applicationAccessGuard,
            featureGuard,
        ],
        data: {
            applicationId: 'test-center',
            featureKey: 'test-center',
            title: 'Partner | Test Center',
        },
        children: [
            {
                path: '',
                pathMatch: 'full',
                canActivate: [partnerRoleGuard],
                data: { minimumOrganizationRole: 'org_staff' },
                loadComponent: () => import('./features/partner/test-center/partner-test-center.component').then((m) => m.PartnerTestCenterComponent),
            },
            {
                path: 'learners',
                canActivate: [partnerRoleGuard],
                // Learner results: managers and above (firestore.rules canReviewTestCenterResults).
                data: { minimumOrganizationRole: 'org_manager' },
                loadComponent: () => import('./features/test-center/pages/learners/test-center-learners.component').then((m) => m.TestCenterLearnersComponent),
            },
            {
                path: 'learners/:userId',
                canActivate: [partnerRoleGuard],
                data: { minimumOrganizationRole: 'org_manager' },
                loadComponent: () => import('./features/test-center/pages/learner-dashboard/test-center-learner-dashboard.component').then((m) => m.TestCenterLearnerDashboardComponent),
            },
        ],
    },
    // -----------------------------------------------------
    // ORGANIZATION BLOG (members read; staff write; managers publish)
    // -----------------------------------------------------
    {
        path: 'partner/org/:organizationId/blog',
        canActivate: [
            authGuard,
            partnerOrganizationGuard,
            // On-demand application: only organizations that requested it.
            applicationAccessGuard,
            featureGuard,
        ],
        data: {
            applicationId: 'blog',
            featureKey: 'blog',
            blogSection: 'organization',
            title: 'Partner | Blog',
            organizationHeader: true,
        },
        children: [
            {
                path: '',
                pathMatch: 'full',
                loadComponent: () => import('./features/blog/pages/blog-feed.component').then((m) => m.BlogFeedComponent),
            },
            {
                path: 'manage',
                canActivate: [partnerRoleGuard],
                data: { minimumOrganizationRole: 'org_manager' },
                loadComponent: () => import('./features/blog/pages/blog-manage.component').then((m) => m.BlogManageComponent),
            },
            {
                path: 'write',
                canActivate: [partnerRoleGuard],
                data: { minimumOrganizationRole: 'org_staff' },
                loadComponent: () => import('./features/blog/pages/blog-editor.component').then((m) => m.BlogEditorComponent),
            },
            {
                path: 'write/:postId',
                canActivate: [partnerRoleGuard],
                data: { minimumOrganizationRole: 'org_staff' },
                loadComponent: () => import('./features/blog/pages/blog-editor.component').then((m) => m.BlogEditorComponent),
            },
            {
                path: ':postId',
                loadComponent: () => import('./features/blog/pages/blog-post.component').then((m) => m.BlogPostComponent),
            },
        ],
    },
    // -----------------------------------------------------
    // DASHBOARDS (Shared Dashboard Engine; everyone views, managers edit)
    // -----------------------------------------------------
    {
        path: 'partner/org/:organizationId/dashboards',
        canActivate: [
            authGuard,
            partnerOrganizationGuard,
        ],
        canDeactivate: [leaveDashboardsGuard],
        data: {
            title: 'Partner | Dashboards',
            organizationHeader: true,
        },
        loadComponent: () => import('./features/dashboards/dashboards-page.component').then((m) => m.DashboardsPageComponent),
    },
    // -----------------------------------------------------
    // VIRTUAL CLASSROOM (live sessions; members join, staff schedule)
    // -----------------------------------------------------
    {
        path: 'partner/org/:organizationId/live',
        canActivate: [
            authGuard,
            partnerOrganizationGuard,
            applicationAccessGuard,
            featureGuard,
        ],
        data: {
            applicationId: 'virtual-classroom',
            featureKey: 'virtual-classroom',
            title: 'Partner | Virtual Classroom',
            organizationHeader: true,
        },
        loadComponent: () => import('./features/live/live-sessions.component').then((m) => m.LiveSessionsComponent),
    },
    // -----------------------------------------------------
    // TRAINING GROUPS (cohorts; staff and above see all, members their own)
    // -----------------------------------------------------
    {
        path: 'partner/org/:organizationId/training-groups',
        canActivate: [
            authGuard,
            partnerOrganizationGuard,
            applicationAccessGuard,
            featureGuard,
        ],
        data: {
            applicationId: 'training-groups',
            featureKey: 'training-groups',
            title: 'Partner | Training Groups',
            organizationHeader: true,
        },
        loadComponent: () => import('./features/training-groups/training-groups.component').then((m) => m.TrainingGroupsComponent),
    },
    {
        path: 'partner/org/:organizationId/training-groups/:groupId',
        canActivate: [
            authGuard,
            partnerOrganizationGuard,
            applicationAccessGuard,
            featureGuard,
        ],
        data: {
            applicationId: 'training-groups',
            featureKey: 'training-groups',
            title: 'Partner | Training Group',
            organizationHeader: true,
        },
        loadComponent: () => import('./features/training-groups/training-group-detail.component').then((m) => m.TrainingGroupDetailComponent),
    },
    // Join link for a training group (request to join or apply).
    // Not behind authGuard: the page asks people to sign in and brings them back.
    {
        path: 'join/:organizationId/:groupId',
        data: {
            title: 'Zebron | Join a training group',
        },
        loadComponent: () => import('./features/training-groups/training-group-join.component').then((m) => m.TrainingGroupJoinComponent),
    },
    // -----------------------------------------------------
    // LEARNING ADMINISTRATION (Courses, Test Center, Virtual Classroom; staff and above)
    // -----------------------------------------------------
    {
        path: 'partner/org/:organizationId/learning/manage',
        canActivate: [
            authGuard,
            partnerOrganizationGuard,
            partnerRoleGuard,
            featureGuard,
        ],
        // The page shows a card per active capability (and redirects when
        // the Test Center is the only one), so no single application guard.
        data: {
            featureKey: 'learning',
            minimumOrganizationRole: 'org_staff',
            title: 'Partner | Learning administration',
            organizationHeader: true,
        },
        loadComponent: () => import('./features/partner/learning/learning-admin.component').then((m) => m.LearningAdminComponent),
    },
    {
        // Team progress: assignments, completions and certificates (managers).
        path: 'partner/org/:organizationId/learning/progress',
        canActivate: [
            authGuard,
            partnerOrganizationGuard,
            partnerRoleGuard,
            applicationAccessGuard,
            featureGuard,
        ],
        data: {
            applicationId: 'courses',
            featureKey: 'courses',
            minimumOrganizationRole: 'org_manager',
            title: 'Partner | Team progress',
            organizationHeader: true,
        },
        loadComponent: () => import('./features/partner/learning/team-progress.component').then((m) => m.TeamProgressComponent),
    },
    // -----------------------------------------------------
    // ORGANIZATION COURSES (members learn; the organization's own courses plus Zebron's)
    // -----------------------------------------------------
    {
        path: 'partner/org/:organizationId/courses',
        canActivate: [
            authGuard,
            partnerOrganizationGuard,
            // Courses is a Learning capability the organization requests.
            applicationAccessGuard,
            featureGuard,
        ],
        data: {
            applicationId: 'courses',
            featureKey: 'courses',
            title: 'Partner | Courses',
            organizationHeader: true,
        },
        children: [
            {
                path: '',
                pathMatch: 'full',
                loadComponent: () => import('./features/courses/pages/my-learning.component').then((m) => m.MyLearningComponent),
            },
            {
                // Zebron Coding Lab: projects and exercises (lessons run code in place).
                path: 'coding-lab',
                data: { title: 'Partner | Coding Lab' },
                loadComponent: () => import('./features/coding-lab/coding-lab-page.component').then((m) => m.CodingLabPageComponent),
            },
            {
                path: 'catalog',
                data: { title: 'Partner | Course catalog' },
                loadComponent: () => import('./features/courses/pages/course-catalog.component').then((m) => m.CourseCatalogComponent),
            },
            {
                path: 'certificates',
                data: { title: 'Partner | Certificates' },
                loadComponent: () => import('./features/courses/pages/my-certificates.component').then((m) => m.MyCertificatesComponent),
            },
            {
                path: 'certifications',
                data: { title: 'Partner | Certifications' },
                loadComponent: () => import('./features/courses/pages/certification-list.component').then((m) => m.CertificationListComponent),
            },
            {
                path: 'certifications/:certificationKey',
                data: { title: 'Partner | Certification' },
                loadComponent: () => import('./features/courses/pages/certification-detail.component').then((m) => m.CertificationDetailComponent),
            },
            {
                path: 'certifications/:certificationKey/exam',
                canActivate: [authGuard],
                data: { title: 'Partner | Certification exam' },
                loadComponent: () => import('./features/courses/pages/certification-exam.component').then((m) => m.CertificationExamComponent),
            },
            {
                path: 'manage',
                canActivate: [partnerRoleGuard],
                // Staff write drafts and submit them; managers publish (see firestore.rules).
                data: { minimumOrganizationRole: 'org_staff' },
                loadComponent: () => import('./features/courses/builder/course-manage.component').then((m) => m.CourseManageComponent),
            },
            {
                // Learners' reviews and private feedback on the organization's own courses.
                path: 'manage/reviews',
                canActivate: [partnerRoleGuard],
                data: { minimumOrganizationRole: 'org_manager' },
                loadComponent: () => import('./features/courses/builder/course-feedback.component').then((m) => m.CourseFeedbackComponent),
            },
            {
                path: 'manage/:courseId',
                canActivate: [partnerRoleGuard],
                data: { minimumOrganizationRole: 'org_staff' },
                canDeactivate: [leaveCourseBuilderGuard],
                loadComponent: () => import('./features/courses/builder/course-builder.component').then((m) => m.CourseBuilderComponent),
            },
            {
                path: ':courseId',
                loadComponent: () => import('./features/courses/pages/course-page.component').then((m) => m.CoursePageComponent),
            },
            {
                path: ':courseId/lessons/:lessonId',
                canActivate: [authGuard],
                loadComponent: () => import('./features/courses/pages/lesson-player.component').then((m) => m.LessonPlayerComponent),
            },
            {
                path: ':courseId/summary',
                canActivate: [authGuard],
                loadComponent: () => import('./features/courses/pages/course-summary.component').then((m) => m.CourseSummaryComponent),
            },
            {
                // Review the course's Quick Check questions as spaced-repetition flashcards.
                path: ':courseId/flashcards',
                canActivate: [authGuard],
                data: { title: 'Zebron | Flashcards' },
                loadComponent: () => import('./features/courses/flashcards/course-flashcards.component').then((m) => m.CourseFlashcardsComponent),
            },
            {
                path: ':courseId/exam',
                canActivate: [authGuard],
                loadComponent: () => import('./features/courses/pages/course-exam.component').then((m) => m.CourseExamComponent),
            },
            {
                path: ':courseId/certificate',
                canActivate: [authGuard],
                loadComponent: () => import('./features/courses/pages/course-certificate.component').then((m) => m.CourseCertificateComponent),
            },
        ],
    },
    // -----------------------------------------------------
    // ORGANIZATION KNOWLEDGE
    // -----------------------------------------------------
    {
        path: 'partner/org/:organizationId/knowledge',
        canActivate: [
            authGuard,
            partnerOrganizationGuard,
            applicationAccessGuard,
        ],
        data: {
            applicationId: 'knowledge',
            title: 'Partner | Knowledge Center',
            organizationHeader: true,
        },
        children: [
            {
                // Reader: everyone in the organization.
                path: '',
                pathMatch: 'full',
                loadComponent: () => import('./features/partner/knowledge/organization-knowledge.component').then((m) => m.OrganizationKnowledgeComponent),
            },
            {
                path: 'articles/:source/:articleId',
                loadComponent: () => import('./features/partner/knowledge/organization-knowledge-article.component').then((m) => m.OrganizationKnowledgeArticleComponent),
            },
            {
                // Management (dashboard gear): staff, managers, admins and owners.
                path: 'manage',
                canActivate: [partnerRoleGuard],
                data: { minimumOrganizationRole: 'org_staff', title: 'Partner | Manage Knowledge Center' },
                loadComponent: () => import('./features/partner/knowledge/organization-knowledge-manager.component').then((m) => m.OrganizationKnowledgeManagerComponent),
            },
            {
                path: 'manage/new',
                canActivate: [partnerRoleGuard],
                data: { minimumOrganizationRole: 'org_staff', title: 'Partner | New Article' },
                loadComponent: () => import('./features/partner/knowledge/organization-knowledge-editor.component').then((m) => m.OrganizationKnowledgeEditorComponent),
            },
            {
                path: 'manage/:articleId/edit',
                canActivate: [partnerRoleGuard],
                data: { minimumOrganizationRole: 'org_staff', title: 'Partner | Edit Article' },
                loadComponent: () => import('./features/partner/knowledge/organization-knowledge-editor.component').then((m) => m.OrganizationKnowledgeEditorComponent),
            },
        ],
    },
    // -----------------------------------------------------
    // APPOINTMENTS (online booking): the organization's side.
    // Bookings: staff and above (staff see their own, server-side);
    // settings: managers and above.
    // -----------------------------------------------------
    {
        path: 'partner/org/:organizationId/appointments',
        canActivate: [
            authGuard,
            partnerOrganizationGuard,
            applicationAccessGuard,
            partnerRoleGuard,
            featureGuard,
        ],
        data: {
            applicationId: 'appointments',
            featureKey: 'appointments',
            title: 'Partner | Appointments',
            organizationHeader: true,
            minimumOrganizationRole: 'org_staff',
        },
        loadComponent: () => import('./features/appointments/bookings/appointments-bookings.component').then((m) => m.AppointmentsBookingsComponent),
    },
    {
        path: 'partner/org/:organizationId/appointments/settings',
        canActivate: [
            authGuard,
            partnerOrganizationGuard,
            applicationAccessGuard,
            partnerRoleGuard,
            featureGuard,
        ],
        data: {
            applicationId: 'appointments',
            featureKey: 'appointments',
            title: 'Partner | Online booking settings',
            organizationHeader: true,
            minimumOrganizationRole: 'org_manager',
        },
        loadComponent: () => import('./features/appointments/setup/appointments-setup.component').then((m) => m.AppointmentsSetupComponent),
    },
    // -----------------------------------------------------
    // ZEBRON POS: Zebron's page about the POS (who can use it, open it).
    // The till runs on its own website (features/pos/pos-address.ts).
    // -----------------------------------------------------
    {
        path: 'partner/org/:organizationId/pos',
        canActivate: [
            authGuard,
            partnerOrganizationGuard,
            applicationAccessGuard,
            partnerRoleGuard,
            featureGuard,
        ],
        data: {
            applicationId: 'pos',
            featureKey: 'pos',
            title: 'Partner | Zebron POS',
            organizationHeader: true,
            minimumOrganizationRole: 'org_staff',
        },
        loadComponent: () => import('./features/pos/pos-home.component').then((m) => m.PosHomeComponent),
    },
    {
        path: 'partner/org/:organizationId/shop-orders',
        canMatch: [() => shopOrdersOpen()],
        canActivate: [
            authGuard,
            partnerOrganizationGuard,
            applicationAccessGuard,
            partnerRoleGuard,
            featureGuard,
        ],
        data: {
            applicationId: 'pos',
            featureKey: 'pos',
            title: 'Partner | Online orders',
            organizationHeader: true,
            minimumOrganizationRole: 'org_manager',
        },
        loadComponent: () => import('./features/shop-orders/manage/shop-manage.component').then((m) => m.ShopManageComponent),
    },
    // -----------------------------------------------------
    // ASSETS & INVENTORY (ZEB-INV-ARC-001): every member (My equipment);
    // staff and above see the register. The pages and firestore.rules of
    // the zebron-pos database apply the roles.
    // -----------------------------------------------------
    {
        path: 'partner/org/:organizationId/inventory',
        canActivate: [authGuard, partnerOrganizationGuard, applicationAccessGuard],
        data: {
            applicationId: 'assets-inventory',
            title: 'Partner | Assets and inventory',
            organizationHeader: true,
        },
        loadChildren: () => import('./features/inventory/inventory.routes').then((m) => m.INVENTORY_ROUTES),
    },
    // -----------------------------------------------------
    // EDUCORE, the school application (ZEB-EDU-ARC-001): staging only for
    // now. Its roles are its own; firestore.rules of the zebron-pos
    // database apply them.
    // -----------------------------------------------------
    {
        path: 'partner/org/:organizationId/educore',
        canActivate: [authGuard, partnerOrganizationGuard, applicationAccessGuard],
        data: { applicationId: 'educore', title: 'Partner | School', organizationHeader: true },
        loadChildren: () => import('./features/educore/educore.routes').then((m) => m.EDUCORE_ROUTES),
    },
    // The parent and student portals of the schools (ZEB-EDU-ARC-002): any
    // account; educorePortal checks each link at every call.
    {
        path: 'my-school',
        canActivate: [authGuard],
        data: { title: 'Zebron | My school' },
        loadComponent: () => import('./features/educore/portal/my-school.component').then((m) => m.MySchoolComponent),
    },
    // -----------------------------------------------------
    // ABOUT OUR SCHOOL / ABOUT US (ZEB-PLT-ARC-008): staff read it;
    // aboutPageAction decides who edits.
    // -----------------------------------------------------
    {
        // My work: tasks, my team, my job. For staff and above: workAction decides.
        path: 'partner/org/:organizationId/work',
        canActivate: [authGuard, partnerOrganizationGuard],
        data: { title: 'Partner | My work', organizationHeader: true },
        loadChildren: () => import('./features/work/work.routes').then((m) => m.WORK_ROUTES),
    },
    {
        path: 'partner/org/:organizationId/about',
        canActivate: [authGuard, partnerOrganizationGuard],
        data: { title: 'Partner | About', organizationHeader: true },
        loadChildren: () => import('./features/about/about.routes').then((m) => m.ABOUT_ROUTES),
    },
    {
        // The address in a tag's QR code: opens the item, after sign-in if needed.
        path: 't/:orgKey/:tag',
        data: { title: 'Zebron | Tag' },
        loadComponent: () => import('./features/inventory/tag-link.component').then((m) => m.TagLinkComponent),
    },
    // -----------------------------------------------------
    // ORGANIZATION BUSINESS OPERATIONS
    // -----------------------------------------------------
    {
        path: 'partner/org/:organizationId/business-operations',
        canActivate: [
            authGuard,
            partnerOrganizationGuard,
            applicationAccessGuard,
            partnerRoleGuard,
        ],
        data: {
            applicationId: 'business-operations',
            title: 'Partner | Business Operations',
            // Finances and compliance: managers and above (firestore.rules).
            minimumOrganizationRole: 'org_manager',
        },
        loadComponent: () => import('./features/business/pages/business-dashboard/business-dashboard.component').then((m) => m.BusinessDashboardComponent),
    },
    {
        path: 'partner/org/:organizationId/business-operations/profile',
        canActivate: [
            authGuard,
            partnerOrganizationGuard,
            applicationAccessGuard,
            partnerRoleGuard,
        ],
        data: {
            applicationId: 'business-operations',
            title: 'Partner | Business Profile',
            minimumOrganizationRole: 'org_manager',
        },
        loadComponent: () => import('./features/business/pages/business-profile/business-profile.component').then((m) => m.BusinessProfileComponent),
    },
    // -----------------------------------------------------
    // PARTNER ADMINISTRATION
    // -----------------------------------------------------
    {
        path: 'partner/dashboard',
        data: {
            title: 'Zebron | Partner Dashboard',
        },
        canActivate: [
            authGuard,
            partnerAdminGuard,
        ],
        children: [
            {
                path: '',
                pathMatch: 'full',
                loadComponent: () => import('./features/partner/pages/partner-admin/partner-admin.component').then((m) => m.PartnerAdminComponent),
            },
            {
                path: 'settings',
                loadComponent: () => import('./features/partner/pages/partner-settings/partner-settings.component').then((m) => m.PartnerSettingsComponent),
            },
        ],
    },
    // -----------------------------------------------------
    // PARTNER PROGRAMS
    // -----------------------------------------------------
    {
        // Programs are now created in the Test Center Structure view.
        path: 'partner/org/:organizationId/programs',
        redirectTo: '/partner/org/:organizationId/test-center',
        pathMatch: 'full',
    },
    // -----------------------------------------------------
    // PARTNER TEST CENTER QUESTIONS
    // -----------------------------------------------------
    {
        path: 'partner/org/:organizationId/test-center/questions',
        canActivate: [
            authGuard,
            partnerOrganizationGuard,
            applicationAccessGuard,
            featureGuard,
            partnerRoleGuard,
        ],
        data: {
            applicationId: 'test-center',
            title: 'Partner | Test Center Questions',
            featureKey: 'test-center',
            minimumOrganizationRole: 'org_staff',
        },
        loadComponent: () => import('./features/partner/pages/partner-test-questions/partner-test-questions.component').then((m) => m.PartnerTestQuestionsComponent),
    },
    // =====================================================
    // ADMINISTRATION
    // =====================================================
    // -----------------------------------------------------
    // INTERNAL BLOG (Zebron staff)
    // -----------------------------------------------------
    {
        path: 'admin/blog',
        canActivate: [adminGuard],
        data: {
            blogSection: 'internal',
            title: 'Admin | Internal Blog',
            header: 'Zebron Internal',
        },
        children: [
            {
                path: '',
                pathMatch: 'full',
                loadComponent: () => import('./features/blog/pages/blog-feed.component').then((m) => m.BlogFeedComponent),
            },
            {
                path: 'manage',
                loadComponent: () => import('./features/blog/pages/blog-manage.component').then((m) => m.BlogManageComponent),
            },
            {
                path: 'write',
                loadComponent: () => import('./features/blog/pages/blog-editor.component').then((m) => m.BlogEditorComponent),
            },
            {
                path: 'write/:postId',
                loadComponent: () => import('./features/blog/pages/blog-editor.component').then((m) => m.BlogEditorComponent),
            },
            {
                path: ':postId',
                loadComponent: () => import('./features/blog/pages/blog-post.component').then((m) => m.BlogPostComponent),
            },
        ],
    },
    // -----------------------------------------------------
    // ADMIN DASHBOARD
    // -----------------------------------------------------
    {
        path: 'admin',
        data: {
            title: 'Admin | Admin Dashboard',
        },
        canActivate: [adminGuard],
        loadComponent: () => import('./features/admin/pages/admin-dashboard/admin-dashboard.component').then((m) => m.AdminDashboardComponent),
    },
    // -----------------------------------------------------
    // ADMIN ORGANIZATIONS
    // -----------------------------------------------------
    {
        path: 'admin/organizations',
        canActivate: [adminGuard],
        data: {
            title: 'Admin | Organizations',
        },
        loadComponent: () => import('./features/admin/pages/organizations/organization-admin.component').then((m) => m.OrganizationAdminComponent),
    },
    // -----------------------------------------------------
    // ADMIN USERS
    // -----------------------------------------------------
    {
        path: 'admin/users',
        data: {
            title: 'Admin | Users',
        },
        canActivate: [adminGuard],
        loadComponent: () => import('./features/admin/pages/users/user-admin.component').then((m) => m.UserAdminComponent),
    },
    // -----------------------------------------------------
    // ADMIN RESOURCES
    // -----------------------------------------------------
    {
        path: 'admin/resources',
        canActivate: [adminGuard, featureGuard],
        data: {
            featureKey: 'resources',
            title: 'Admin | Resources',
        },
        loadComponent: () => import('./features/admin/pages/resources/resource-admin.component').then((m) => m.ResourceAdminComponent),
    },
    // -----------------------------------------------------
    // ADMIN RESOURCE TYPES
    // -----------------------------------------------------
    {
        path: 'admin/resource-types',
        canActivate: [adminGuard, featureGuard],
        data: {
            title: 'Admin | Resource Types',
            featureKey: 'resources',
        },
        loadComponent: () => import('./features/admin/pages/resource-types/resource-type-admin.component').then((m) => m.ResourceTypeAdminComponent),
    },
    // -----------------------------------------------------
    // ADMIN HOME PAGE LOOK (gallery of "e" decorations)
    // -----------------------------------------------------
    {
        path: 'admin/appearance',
        canActivate: [adminGuard],
        data: {
            title: 'Admin | Home page look',
            header: 'Home page look',
        },
        loadComponent: () => import('./features/admin/pages/appearance/home-look-admin.component').then((m) => m.HomeLookAdminComponent),
    },
    // -----------------------------------------------------
    // ADMIN AI AND CONTENT CHECKS
    // -----------------------------------------------------
    {
        path: 'admin/ai-content',
        canActivate: [adminGuard],
        data: {
            title: 'Admin | AI and content checks',
            header: 'AI and content checks',
        },
        loadComponent: () => import('./features/admin/pages/ai-content/ai-content-admin.component').then((m) => m.AiContentAdminComponent),
    },
    // -----------------------------------------------------
    // ADMIN TOPICS ("Search by Category" on /resources)
    // -----------------------------------------------------
    {
        path: 'admin/topics',
        canActivate: [adminGuard],
        data: {
            title: 'Admin | Topics',
            header: 'Topics',
        },
        loadComponent: () => import('./features/admin/pages/topics/topic-admin.component').then((m) => m.TopicAdminComponent),
    },
    // -----------------------------------------------------
    // ADMIN CATEGORIES
    // -----------------------------------------------------
    {
        path: 'admin/categories',
        data: {
            title: 'Admin | Categories',
        },
        canActivate: [adminGuard],
        loadComponent: () => import('./features/admin/pages/categories/category-admin.component').then((m) => m.CategoryAdminComponent),
    },
    // -----------------------------------------------------
    // ADMIN LOCATIONS
    // -----------------------------------------------------
    {
        path: 'admin/locations',
        data: {
            title: 'Admin | Locations',
        },
        canActivate: [adminGuard],
        loadComponent: () => import('./features/admin/pages/locations/location-admin.component').then((m) => m.LocationAdminComponent),
    },
    // -----------------------------------------------------
    // ADMIN SUBMISSIONS
    // -----------------------------------------------------
    {
        path: 'admin/submissions',
        data: {
            title: 'Admin | Submissions',
        },
        canActivate: [adminGuard],
        loadComponent: () => import('./features/admin/pages/submissions/submission-admin.component').then((m) => m.SubmissionAdminComponent),
    },
    // -----------------------------------------------------
    // ADMIN JOBS
    // -----------------------------------------------------
    {
        path: 'admin/jobs',
        canActivate: [adminGuard],
        data: {
            title: 'Admin | Jobs',
        },
        loadComponent: () => import('./features/admin/pages/jobs/job-admin.component').then((m) => m.JobAdminComponent),
    },
    {
        path: 'admin/jobs/applications',
        canActivate: [adminGuard],
        data: { title: 'Admin | Job applications' },
        loadComponent: () => import('./features/admin/pages/jobs/job-applications.component').then((m) => m.JobApplicationsComponent),
    },
    {
        path: 'admin/jobs/new',
        canActivate: [adminGuard],
        data: {
            title: 'Admin | Add a job',
        },
        loadComponent: () => import('./features/admin/pages/jobs/job-form/job-form.component').then((m) => m.JobFormComponent),
    },
    {
        path: 'admin/jobs/:id/edit',
        canActivate: [adminGuard],
        data: {
            title: 'Admin | Edit a job',
        },
        loadComponent: () => import('./features/admin/pages/jobs/job-form/job-form.component').then((m) => m.JobFormComponent),
    },
    // -----------------------------------------------------
    // ADMIN TAX & PAY
    // -----------------------------------------------------
    {
        path: 'admin/tax-pay',
        canActivate: [adminGuard],
        data: {
            title: 'Admin | Tax & Pay',
        },
        loadComponent: () => import('./features/admin/pages/tax-pay/tax-pay-admin.component').then((m) => m.TaxPayAdminComponent),
    },
    // -----------------------------------------------------
    // ADMIN TEST CENTER
    // -----------------------------------------------------
    {
        // Zebron's quizzes and topics (platform admins).
        path: 'admin/test-center',
        canActivate: [adminGuard, featureGuard],
        data: {
            featureKey: 'test-center',
            title: 'Admin | Test Center',
        },
        loadComponent: () => import('./features/admin/pages/test-center/test-center-admin.component').then((m) => m.TestCenterAdminComponent),
    },
    {
        path: 'admin/test-center/questions',
        canActivate: [adminGuard, featureGuard],
        data: {
            featureKey: 'test-center',
            title: 'Admin | Test Center Questions',
        },
        loadComponent: () => import('./features/admin/pages/test-questions/test-question-admin.component').then((m) => m.TestQuestionAdminComponent),
    },
    // Old admin pages: quizzes and topics are now one Structure page.
    {
        path: 'admin/test-center/courses',
        pathMatch: 'full',
        redirectTo: '/admin/test-center',
    },
    {
        path: 'admin/test-center/topics',
        pathMatch: 'full',
        redirectTo: '/admin/test-center',
    },
    // -----------------------------------------------------
    // ADMIN COMMUNITY
    // -----------------------------------------------------
    {
        path: 'admin/community/topics',
        canActivate: [adminGuard, featureGuard],
        data: {
            featureKey: 'community',
            title: 'Admin | Community | Topics',
        },
        loadComponent: () => import('./features/admin/pages/community/topics/community-topics-admin').then((m) => m.CommunityTopicsAdminComponent),
    },
    {
        path: 'admin/policies',
        canActivate: [adminGuard],
        data: {
            title: 'Admin | Policies',
        },
        loadComponent: () => import('./features/admin/pages/policies/policies-admin.component').then((m) => m.PoliciesAdminComponent),
    },
    {
        path: 'admin/community/moderation',
        canActivate: [adminGuard, featureGuard],
        data: {
            featureKey: 'community',
            title: 'Admin | Community | Moderation',
            header: 'Community',
        },
        loadComponent: () => import('./features/community/pages/community-moderation/community-moderation.component').then((m) => m.CommunityModerationComponent),
    },
    // -----------------------------------------------------
    // ADMIN KNOWLEDGE CENTER
    // -----------------------------------------------------
    // -----------------------------------------------------
    // ADMIN → MANAGEMENT DASHBOARD (visitors, interest, outcomes, speed)
    // -----------------------------------------------------
    {
        path: 'admin/employees',
        canActivate: [adminGuard],
        data: {
            title: 'Admin | Employees',
            header: 'Employees',
        },
        loadComponent: () => import('./features/admin/pages/employees/employees-admin.component').then((m) => m.EmployeesAdminComponent),
    },
    {
        path: 'admin/insights',
        canActivate: [adminGuard],
        data: {
            title: 'Admin | Management dashboard',
            header: 'Management dashboard',
        },
        loadComponent: () => import('./features/admin/pages/insights/insights-admin.component').then((m) => m.InsightsAdminComponent),
    },
    // -----------------------------------------------------
    // ADMIN → USAGE AND COSTS (email, AI, storage by organization)
    // -----------------------------------------------------
    {
        path: 'admin/usage',
        canActivate: [adminGuard],
        data: {
            title: 'Admin | Usage and costs',
        },
        loadComponent: () => import('./features/admin/pages/usage/usage-admin.component').then((m) => m.UsageAdminComponent),
    },
    // -----------------------------------------------------
    // ADMIN → ONLINE BOOKING (organizations using Appointments)
    // -----------------------------------------------------
    {
        path: 'admin/appointments',
        canActivate: [adminGuard],
        data: {
            title: 'Admin | Online booking',
        },
        loadComponent: () => import('./features/admin/pages/appointments/appointments-admin.component').then((m) => m.AppointmentsAdminComponent),
    },
    // -----------------------------------------------------
    // ADMIN → LEARNING ACTIVITY (live, platform-wide)
    // -----------------------------------------------------
    {
        path: 'admin/learning-activity',
        canActivate: [adminGuard],
        data: {
            title: 'Admin | Learning activity',
        },
        loadComponent: () => import('./features/admin/pages/learning-activity/learning-activity.component').then((m) => m.LearningActivityComponent),
    },
    {
        path: 'admin/knowledge',
        canActivate: [adminGuard],
        data: {
            title: 'Admin | Knowledge Center',
        },
        loadComponent: () => import('./features/admin/pages/knowledge/knowledge-center.component').then((m) => m.KnowledgeCenterComponent),
    },
    {
        path: 'admin/knowledge/new',
        canActivate: [adminGuard],
        data: {
            title: 'Admin | New Knowledge Article',
        },
        loadComponent: () => import('./features/admin/pages/knowledge/components/knowledge-article-editor/knowledge-article-editor.component').then((m) => m.KnowledgeArticleEditorComponent),
    },
    {
        path: 'admin/knowledge/import-guide',
        canActivate: [adminGuard],
        data: {
            title: 'Admin | Import Guide Articles',
        },
        loadComponent: () => import('./features/admin/pages/knowledge/guide-import/knowledge-guide-import.component').then((m) => m.KnowledgeGuideImportComponent),
    },
    {
        path: 'admin/knowledge/:id/edit',
        canActivate: [adminGuard],
        data: {
            title: 'Admin | Edit Knowledge Article',
        },
        loadComponent: () => import('./features/admin/pages/knowledge/components/knowledge-article-editor/knowledge-article-editor.component').then((m) => m.KnowledgeArticleEditorComponent),
    },
    {
        path: 'admin/knowledge/:id',
        canActivate: [adminGuard],
        data: {
            title: 'Admin | Knowledge Article',
            header: 'Knowledge Center',
        },
        loadComponent: () => import('./features/admin/pages/knowledge/knowledge-article-page.component').then((m) => m.KnowledgeArticlePageComponent),
    },
    // Old addresses (before the Knowledge Center left Configuration).
    { path: 'admin/configuration/knowledge', redirectTo: '/admin/knowledge', pathMatch: 'full' },
    { path: 'admin/configuration/knowledge/new', redirectTo: '/admin/knowledge/new', pathMatch: 'full' },
    { path: 'admin/configuration/knowledge/import-guide', redirectTo: '/admin/knowledge/import-guide', pathMatch: 'full' },
    { path: 'admin/configuration/knowledge/:id/edit', redirectTo: '/admin/knowledge/:id/edit', pathMatch: 'full' },
    { path: 'admin/configuration/knowledge/:id', redirectTo: '/admin/knowledge/:id', pathMatch: 'full' },
    // -----------------------------------------------------
    // ADMIN BACKUPS
    // -----------------------------------------------------
    {
        path: 'admin/backups',
        canActivate: [adminGuard],
        data: {
            title: 'Admin | Backups',
        },
        loadComponent: () => import('./features/admin/pages/backups/platform-backups.component').then((m) => m.PlatformBackupsComponent),
    },
    // -----------------------------------------------------
    // ADMIN COUNTRY PROFILES (ZEB-PLT-ARC-003)
    // -----------------------------------------------------
    {
        path: 'admin/configuration/countries',
        canActivate: [adminGuard],
        data: {
            title: 'Admin | Country profiles',
        },
        loadComponent: () => import('./features/admin/pages/country-profiles/country-profiles.component').then((m) => m.CountryProfilesComponent),
    },
    // -----------------------------------------------------
    // ADMIN PRICES (/pricing)
    // -----------------------------------------------------
    {
        path: 'admin/pricing',
        canActivate: [adminGuard],
        canDeactivate: [(page: { canLeave?: () => boolean | Promise<boolean> }) => page?.canLeave?.() ?? true],
        data: {
            title: 'Admin | Prices',
        },
        loadComponent: () => import('./features/admin/pages/pricing/pricing-admin.component').then((m) => m.PricingAdminComponent),
    },
    // -----------------------------------------------------
    // ADMIN SUBSCRIPTIONS (paid by hand, ZEB-PLT-ARC-010)
    // -----------------------------------------------------
    {
        path: 'admin/subscriptions',
        canActivate: [adminGuard],
        data: {
            title: 'Admin | Subscriptions',
        },
        loadComponent: () => import('./features/admin/pages/subscriptions/subscriptions-admin.component').then((m) => m.SubscriptionsAdminComponent),
    },
    // -----------------------------------------------------
    // ADMIN HELP ASSISTANT SETTINGS
    // -----------------------------------------------------
    {
        path: 'admin/configuration/help-assistant',
        canActivate: [adminGuard],
        data: {
            title: 'Admin | Help Assistant',
        },
        loadComponent: () => import('./features/admin/pages/help-assistant/help-assistant-settings.component').then((m) => m.HelpAssistantSettingsComponent),
    },
    // -----------------------------------------------------
    // ADMIN CONFIGURATION / CONTROL CENTER
    // -----------------------------------------------------
    {
        // Always open a named tab, so switching tabs keeps the same page.
        path: 'admin/configuration',
        pathMatch: 'full',
        redirectTo: '/admin/configuration/overview',
    },
    {
        // A Control Center tab by name, e.g. /admin/configuration/maintenance.
        path: 'admin/configuration/:tab',
        canActivate: [adminGuard],
        data: {
            title: 'Admin | Configuration',
        },
        loadComponent: () => import('./features/admin/pages/configuration/configuration.component').then((m) => m.ConfigurationComponent),
    },
    // -----------------------------------------------------
    // ADMIN BUSINESS OPERATIONS
    // -----------------------------------------------------
    {
        path: 'admin/business',
        canActivate: [adminGuard, featureGuard],
        data: {
            title: 'Admin | Business Operations',
            featureKey: 'business-operations',
        },
        loadComponent: () => import('./features/business/pages/business-dashboard/business-dashboard.component').then((m) => m.BusinessDashboardComponent),
    },
    {
        path: 'admin/business/profile',
        canActivate: [adminGuard, featureGuard],
        data: {
            title: 'Admin | Business Profile',
            featureKey: 'business-operations',
        },
        loadComponent: () => import('./features/business/pages/business-profile/business-profile.component').then((m) => m.BusinessProfileComponent),
    },
    // -----------------------------------------------------
    // ADMIN CONTACT
    // -----------------------------------------------------
    {
        path: 'admin/contact',
        data: {
            title: 'Admin | Contact Mailbox',
        },
        canActivate: [adminGuard],
        loadComponent: () => import('./features/admin/pages/contact/contact-mailbox.component').then((m) => m.ContactMailboxComponent),
    },
    {
        path: 'admin/contact/sent',
        data: {
            title: 'Admin | Sent Email',
        },
        canActivate: [adminGuard],
        loadComponent: () => import('./features/admin/pages/contact/sent/sent-email.component').then((m) => m.SentEmailComponent),
    },
    // =====================================================
    // SYSTEM
    // =====================================================
    // -----------------------------------------------------
    // FEATURE UNAVAILABLE
    // -----------------------------------------------------
    //
    // IMPORTANT:
    // This route must NOT use featureGuard.
    //
    {
        // Members of a suspended, archived or not-yet-active organization.
        path: 'organization-unavailable/:organizationId',
        canActivate: [authGuard],
        data: {
            title: 'Zebron | Organization unavailable',
        },
        loadComponent: () => import('./features/partner/pages/organization-unavailable/organization-unavailable.component').then((m) => m.OrganizationUnavailableComponent),
    },
    {
        path: 'feature-unavailable',
        data: {
            title: 'Zebron | Unavailable',
        },
        loadComponent: () => import('./shared/pages/feature-unavailable/feature-unavailable.component').then((m) => m.FeatureUnavailableComponent),
    },
    // -----------------------------------------------------
    // NOT FOUND
    // -----------------------------------------------------
    {
        path: '**',
        loadComponent: () => import('./features/errors/pages/not-found/not-found.component').then((m) => m.NotFoundComponent),
    },
];
