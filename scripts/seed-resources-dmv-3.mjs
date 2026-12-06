/**
 * Batch 3 of the public Resources directory (/resources): 20 listings spread
 * over the categories that had the fewest (basic needs, business, education,
 * re-entry, transportation, youth, mental health, older adults, government,
 * utilities and crisis), for DC, Maryland, Virginia and nationwide online help.
 * Descriptions are kept short and plain.
 *
 * Every listing was checked on 5 December 2026 against the provider's own
 * website or a government page (sourceUrl). Hours are only given where the
 * official page states them.
 *
 * Checked and left out this time: Living Classrooms Foundation workforce
 * programs (no eligibility or program details on its pages), Martha's Table
 * (site behind a bot check), Goodwill of Greater Washington job training (its
 * training page is gone), Literacy Council of Northern Virginia (now English
 * Empowerment Center, already listed).
 *
 * Usage (from the project root):
 *   node scripts/seed-resources-dmv-3.mjs                      # dry run
 *   node scripts/seed-resources-dmv-3.mjs --apply --draft      # write as drafts to review first
 *   node scripts/seed-resources-dmv-3.mjs --apply              # write, published
 *   node scripts/seed-resources-dmv-3.mjs --apply --overwrite  # also replace listings with the same slug
 */
import { seedResources, run, hours, ALWAYS, NONE, APPOINTMENT, EN, EN_ES } from "./lib/seed-resources.mjs";

const WEEKDAYS_9_5 = hours({ "monday-friday": ["09:00", "17:00"] });

const RESOURCES = [
  // ================= Basic needs =================
  {
    topic: "basic-needs", type: "place",
    name: "So Others Might Eat (SOME)",
    slug: "so-others-might-eat-some",
    description: "A hot breakfast and lunch for anyone who needs one, no questions asked, plus free showers, clothing and a food pantry in the heart of DC.",
    website: "https://some.org/", phone: "202-797-8806", email: "some@some.org",
    location: { address: "71 O St NW", city: "Washington", county: "District of Columbia", state: "DC", zipCode: "20001" },
    serviceArea: "Washington, DC",
    eligibility: "Meals and showers are open to everyone. Clothing depends on what is in stock.",
    howToApply: "Just walk in. Breakfast 7:30–8:30 AM and lunch 11:30 AM–12:30 PM; showers daily 6:00–11:00 AM (ask at the front desk at 60 O St NW); clothing Tuesday and Thursday 9 AM–noon; food pantry Wednesday and Friday 9–11 AM.",
    cost: { free: true, description: "Free" }, languages: EN, online: false, availability: NONE,
    tags: ["free meals", "showers", "clothing", "food pantry", "homeless", "dc"],
    sourceUrl: "https://some.org/emergency-services-daily-meal-service/",
  },
  {
    topic: "basic-needs", type: "place",
    name: "Bread for the City",
    slug: "bread-for-the-city",
    description: "One place for many needs in DC: free monthly groceries, clothing, health care, legal help and social services, at centers in Northwest and Southeast.",
    website: "https://breadforthecity.org/", phone: "202-265-2400",
    location: { address: "1525 7th St NW", city: "Washington", county: "District of Columbia", state: "DC", zipCode: "20001" },
    serviceArea: "Washington, DC",
    eligibility: "DC households (groceries are based on household size). Health care is given regardless of ability to pay.",
    howToApply: "Visit the Food Check-in desk at the Northwest center (1525 7th St NW) or the Southeast center (1700 Marion Barry Ave SE). Pantries are open Monday–Thursday 9 AM–3 PM; you can pick up groceries once a month. For a health appointment call 202-386-7020.",
    cost: { free: true, description: "Free" }, languages: EN, online: false,
    availability: hours({ "monday-thursday": ["09:00", "17:00"], friday: ["09:00", "12:00"] }),
    tags: ["groceries", "food pantry", "clothing", "free clinic", "legal help", "dc"],
    sourceUrl: "https://breadforthecity.org/food/",
  },

  // ================= Business =================
  {
    topic: "business", type: "program",
    name: "DC Small Business Development Center (Howard University)",
    slug: "dc-small-business-development-center",
    description: "One-on-one advice and training for starting or growing a business in DC, from business plans and funding to government contracts, cybersecurity and AI.",
    website: "https://dcsbdc.org/", phone: "202-806-1550", email: "info@dcsbdc.org",
    location: { address: "2600 6th St NW, Room 128", city: "Washington", county: "District of Columbia", state: "DC", zipCode: "20059" },
    serviceArea: "Washington, DC",
    eligibility: "New and existing small businesses. Open to the public.",
    howToApply: "Register as a new client online, then an advisor contacts you. Language assistance is available.",
    applyUrl: "https://ic.dcsbdc.org/reg.aspx?mode=counsel&center=15540&subloc=0",
    cost: { free: false, description: "Ask the center about any fees" }, languages: EN, online: true, availability: APPOINTMENT,
    tags: ["small business", "start a business", "business plan", "funding", "government contracting"],
    sourceUrl: "https://dcsbdc.org/our-services/",
  },
  {
    topic: "business", type: "program",
    name: "Virginia Small Business Development Center (SBDC)",
    slug: "virginia-sbdc",
    description: "Free advising for anyone starting or running a business in Virginia, through 25 regional offices, plus training and webinars.",
    website: "https://www.virginiasbdc.org/", phone: "703-277-7703", email: "help@virginiasbdc.org",
    serviceArea: "Virginia",
    eligibility: "Aspiring entrepreneurs and existing business owners in Virginia.",
    howToApply: "Request an appointment online; you are matched with your regional office (Northern Virginia: Mason SBDC, 703-277-7747).",
    applyUrl: "https://www.virginiasbdc.org/request-appointment/",
    cost: { free: true, description: "No-cost advising; some trainings may charge a fee" }, languages: EN, online: true, availability: APPOINTMENT,
    tags: ["small business", "entrepreneur", "start a business", "virginia"],
    sourceUrl: "https://www.virginiasbdc.org/office-locations/",
  },
  {
    topic: "business", type: "online",
    name: "Kiva U.S. 0% small business loans",
    slug: "kiva-us-small-business-loans",
    description: "Crowdfunded small business loans at 0% interest, with no fees, no collateral and no minimum credit score. Friends and family lend first, then lenders worldwide.",
    website: "https://www.kiva.org/borrow",
    serviceArea: "United States (except businesses in Nevada and North Dakota)",
    eligibility: "18 or older, living and running a business in the U.S., not in foreclosure or bankruptcy, with a PayPal account. Some business types are not eligible. See the full list on Kiva's page.",
    howToApply: "Apply online (30–60 minutes). Approval takes about 20–25 business days, then you invite people you know to lend before the loan goes public. Repayment starts a month after you receive the money.",
    applyUrl: "https://www.kiva.org/borrow",
    cost: { free: true, description: "0% interest, no fees" }, languages: EN, online: true, availability: NONE,
    tags: ["business loan", "0% interest", "crowdfunding", "no credit score", "entrepreneur"],
    sourceUrl: "https://www.kiva.org/borrow",
  },

  // ================= Education =================
  {
    topic: "education", type: "program",
    name: "Washington English Center",
    slug: "washington-english-center",
    description: "Affordable English classes for adult immigrants, taught by trained volunteers, in person in downtown DC or online, mornings or evenings. Also citizenship prep and one-to-one tutoring.",
    website: "https://www.washingtonenglish.org/", phone: "202-387-2222", email: "info@washingtonenglish.org",
    location: { address: "1100 G St NW, Suite 200", city: "Washington", county: "District of Columbia", state: "DC", zipCode: "20005" },
    serviceArea: "Washington, DC area and online",
    eligibility: "Adults 18 and older.",
    howToApply: "Take the placement test, fill in the term registration form and pay online. The Winter 2027 term runs 11 January to 25 March 2027. Payment plans and scholarships are available. Help with registration: drop in Monday–Thursday 9:30 AM–7 PM.",
    applyUrl: "https://www.washingtonenglish.org/students/",
    cost: { free: false, description: "$250 for an 11-week group class; $150 tutoring; $50 citizenship class; scholarships available" }, languages: EN, online: true,
    availability: hours({ "monday-thursday": ["09:30", "19:00"] }),
    tags: ["esl", "english classes", "immigrants", "citizenship", "tutoring"],
    sourceUrl: "https://www.washingtonenglish.org/students/",
  },
  {
    topic: "education", type: "online",
    name: "Khan Academy",
    slug: "khan-academy",
    description: "Free online courses in math, science, reading, computing and more, from kindergarten to early college, in 55+ languages. Khan Academy Kids is a free app for ages 2 to 8.",
    website: "https://www.khanacademy.org/",
    serviceArea: "Online, available everywhere",
    eligibility: "Anyone: students, parents, teachers and adult learners.",
    howToApply: "Open the website or app and create a free account, or start learning without one.",
    applyUrl: "https://www.khanacademy.org/",
    cost: { free: true, description: "Free" }, languages: ["English", "Spanish", "French", "Portuguese"], online: true, availability: ALWAYS,
    tags: ["free courses", "math", "homework help", "ged", "online learning", "kids"],
    sourceUrl: "https://www.khanacademy.org/about",
  },

  // ================= Re-entry =================
  {
    topic: "reentry", type: "program",
    name: "Free Minds Book Club & Writing Workshop",
    slug: "free-minds-book-club",
    description: "Books, writing and a community that stays with you: Free Minds supports young people charged as adults while inside, then helps members coming home with jobs, school, documents and peer support.",
    website: "https://freemindsbookclub.org/", phone: "202-758-0829", email: "mail@freemindsbookclub.org",
    serviceArea: "Washington, DC",
    eligibility: "Free Minds members: incarcerated and formerly incarcerated youths and adults, mostly people from DC who joined through its jail and prison book clubs.",
    howToApply: "Call 202-758-0829 or email mail@freemindsbookclub.org. Returning members get case management, job and school connections, help with vital documents and benefits, and a weekly Reentry Book Club.",
    cost: { free: true, description: "Free" }, languages: EN, online: false, availability: NONE,
    tags: ["reentry", "returning citizens", "youth", "jobs", "books", "iraa"],
    sourceUrl: "https://freemindsbookclub.org/our-work/reentry-services/",
  },
  {
    topic: "reentry", type: "program",
    name: "Friends of Guest House (women's reentry)",
    slug: "friends-of-guest-house",
    description: "A home and a year of support for women coming out of incarceration in Northern Virginia: a residential program, then aftercare, workforce help and mentoring.",
    website: "https://www.friendsofguesthouse.org/", phone: "703-549-8072", email: "info@friendsofguesthouse.org",
    location: { address: "1 E Luray Ave", city: "Alexandria", county: "City of Alexandria", state: "VA", zipCode: "22301" },
    serviceArea: "Northern Virginia",
    eligibility: "Women 18 and older with non-violent offenses, free of alcohol and non-prescribed drugs, on Virginia state probation or parole and in compliance.",
    documentsNeeded: "The completed application with consent forms, a physical exam (with TB test from the last 6 months), and a presentence report or criminal background",
    howToApply: "Download and complete the client application (a lawyer, counselor or probation officer can help). After the paperwork arrives there is a phone interview. Review takes 30 to 90 days.",
    applyUrl: "https://www.friendsofguesthouse.org/",
    cost: { free: true, description: "Ask the program" }, languages: EN, online: false, availability: APPOINTMENT,
    tags: ["reentry", "women", "transitional housing", "probation", "parole", "alexandria"],
    sourceUrl: "https://www.friendsofguesthouse.org/",
  },

  // ================= Transportation =================
  {
    topic: "transportation", type: "program",
    name: "Capital Bikeshare for All ($5 a year)",
    slug: "capital-bikeshare-for-all",
    description: "A full year of Capital Bikeshare for $5, with a $40 monthly ride credit, for people on SNAP, WIC, TANF, Medicaid, SSI/SSDI, LIHEAP and other programs.",
    website: "https://capitalbikeshare.com/pricing/for-all",
    serviceArea: "DC; Arlington, Alexandria, Fairfax County, Falls Church and Fairfax City, VA; Montgomery and Prince George's counties, MD",
    eligibility: "Residents of the service area aged 16 or older who take part in a qualifying state or federal program (for example SNAP, WIC, TANF, SSI/SSDI, LIHEAP, Medicaid, or veterans rated 60%+ disabled).",
    documentsNeeded: "Proof such as an EBT card, a Medicaid card, an SSI/SSDI statement, a discounted utility bill from the last 30 days, or a VA letter",
    howToApply: "Join in the Capital Bikeshare app or online, or in person at a Community Partner such as the Arlington commuter stores.",
    applyUrl: "https://account.capitalbikeshare.com/membership-discounts",
    cost: { free: false, description: "$5 a year; first 60 minutes of each classic-bike ride included" }, languages: EN, online: true, availability: NONE,
    tags: ["bike", "bikeshare", "reduced fare", "snap", "medicaid", "commute"],
    sourceUrl: "https://capitalbikeshare.com/pricing/for-all",
  },
  {
    topic: "transportation", type: "program",
    name: "Kids Ride Free (DC students)",
    slug: "dc-kids-ride-free",
    description: "DC students ride Metrobus, Metrorail and the DC Circulator free within the District with a Kids Ride Free SmarTrip card.",
    website: "https://ddot.dc.gov/page/kids-ride-free-program", phone: "202-673-1740",
    serviceArea: "Washington, DC",
    eligibility: "DC residents aged 5 to 21 enrolled in a public, charter, private or parochial school in DC, or youth in the District's care.",
    howToApply: "Ask your school's ID administrator for the school-year Kids Ride Free SmarTrip card. Carry it: no card, no free ride. Questions: School Transit Subsidy Program Office, 202-673-1740.",
    cost: { free: true, description: "Free" }, languages: EN_ES, online: false,
    availability: hours({ "monday-friday": ["08:15", "16:45"] }),
    tags: ["free metro", "students", "smartrip", "bus", "school"],
    sourceUrl: "https://ddot.dc.gov/page/kids-ride-free-program",
  },

  // ================= Youth =================
  {
    topic: "youth", type: "program",
    name: "Marion Barry Summer Youth Employment Program (MBSYEP)",
    slug: "marion-barry-summer-youth-employment-program",
    description: "Paid summer jobs for DC youth aged 14 to 24 with private companies and government agencies: real work experience and a paycheck.",
    website: "https://summerjobs.dc.gov/page/mbsyep", phone: "202-698-3492",
    location: { address: "4058 Minnesota Ave NE, 2nd Floor", city: "Washington", county: "District of Columbia", state: "DC", zipCode: "20019" },
    serviceArea: "Washington, DC",
    eligibility: "District youth aged 14 to 24.",
    howToApply: "Apply in the youth portal when applications open (the 2026 application is closed; 2027 dates are not posted yet). Questions: DOES Office of Youth Services, 202-698-3492.",
    applyUrl: "https://webapps.does.dc.gov/syep/youthlogin.aspx",
    cost: { free: true, description: "Free; participants are paid" }, languages: EN, online: true, availability: WEEKDAYS_9_5,
    tags: ["summer jobs", "youth employment", "teens", "first job", "dc"],
    sourceUrl: "https://summerjobs.dc.gov/page/mbsyep",
  },
  {
    topic: "youth", type: "program",
    name: "Boys & Girls Clubs of Greater Washington",
    slug: "boys-girls-clubs-greater-washington",
    description: "After-school clubs across DC, Maryland and Northern Virginia with homework help, career skills for teens, leadership groups and a virtual club.",
    website: "https://bgcgw.org/", phone: "202-540-2300",
    serviceArea: "Washington, DC; Maryland (Germantown and Drew-Freeman); Northern Virginia; online",
    eligibility: "Children and teens; each program has its own ages (for example Power Hour 6–12, Career Launch 13–18).",
    howToApply: "Find a club near you on the website, then become a member through the online member portal.",
    applyUrl: "https://bgcgreaterwashington.my.site.com/portal/s/login-home",
    cost: { free: false, description: "Ask your club" }, languages: EN, online: false, availability: NONE,
    tags: ["after school", "homework help", "teens", "kids", "career skills"],
    sourceUrl: "https://bgcgw.org/programs/",
  },
  {
    topic: "youth", type: "program",
    name: "Code in the Schools (Baltimore)",
    slug: "code-in-the-schools",
    description: "Computer science classes and paths from school into tech jobs and college for Baltimore City youth, especially those under-represented in tech.",
    website: "https://codeintheschools.org/", phone: "410-982-0706",
    location: { address: "21 E North Ave, 2nd Floor", city: "Baltimore", county: "Baltimore City", state: "MD", zipCode: "21202" },
    serviceArea: "Baltimore City, MD",
    eligibility: "Baltimore City youth.",
    howToApply: "Contact Code in the Schools through its website or call 410-982-0706 to find a program that fits.",
    applyUrl: "https://codeintheschools.org/contact",
    cost: { free: false, description: "Ask the program" }, languages: EN, online: false, availability: NONE,
    tags: ["coding", "computer science", "youth", "tech careers", "baltimore"],
    sourceUrl: "https://codeintheschools.org/",
  },

  // ================= Mental health =================
  {
    topic: "mental-health", type: "hotline",
    name: "NAMI Maryland HelpLine",
    slug: "nami-maryland-helpline",
    description: "Talk to someone who understands: NAMI Maryland answers questions about mental illness and connects people and families with support groups and classes.",
    website: "https://namimd.org/", phone: "1-877-878-2371",
    serviceArea: "Maryland",
    eligibility: "People living with mental illness, their families and anyone with questions.",
    howToApply: "Call the HelpLine Monday–Friday, 9 AM–5 PM. In a crisis, call or text 988.",
    cost: { free: true, description: "Free" }, languages: EN, online: false, availability: WEEKDAYS_9_5,
    tags: ["mental health", "support group", "family support", "nami"],
    sourceUrl: "https://namimd.org/",
  },

  // ================= Older adults =================
  {
    topic: "older-adults", type: "hotline",
    name: "Iona Senior Services Helpline",
    slug: "iona-senior-services-helpline",
    description: "A helpline answered by licensed social workers for anyone with a question about aging or caregiving, from home care to finding services.",
    website: "https://iona.org/get-help/", phone: "202-895-9448", email: "info@iona.org",
    serviceArea: "Washington, DC region",
    eligibility: "Older adults and caregivers.",
    howToApply: "Call 202-895-9448 Monday–Friday, 9 AM–5 PM, email, or fill in the helpline form. If no one answers, leave a message; calls are returned within one business day.",
    applyUrl: "https://iona.org/get-help/",
    cost: { free: true, description: "Free" }, languages: EN, online: false, availability: WEEKDAYS_9_5,
    tags: ["seniors", "aging", "caregivers", "social worker"],
    sourceUrl: "https://iona.org/get-help/",
  },
  {
    topic: "older-adults", type: "place",
    name: "Arlington County Aging and Disability Services",
    slug: "arlington-aging-disability-services",
    description: "Help to keep living at home in Arlington: care coordination, home care, an adult day program, Medicare counseling and adult protective services.",
    website: "https://www.arlingtonva.us/Government/Departments/DHS/Aging-Disability", phone: "703-228-1700", email: "arlaaa@arlingtonva.us",
    location: { address: "2100 Washington Blvd, 4th Floor", city: "Arlington", county: "Arlington County", state: "VA", zipCode: "22204" },
    serviceArea: "Arlington County, VA",
    eligibility: "People over 60, adults with developmental disabilities, and their caregivers.",
    howToApply: "Call 703-228-1700 (TTY 711), 8 AM–5 PM, or email arlaaa@arlingtonva.us. Interpreters are available.",
    cost: { free: false, description: "Ask about each service" }, languages: EN, online: false,
    availability: hours({ "monday-friday": ["08:00", "17:00"] }),
    tags: ["seniors", "home care", "disability", "medicare counseling", "arlington"],
    sourceUrl: "https://www.arlingtonva.us/Government/Departments/DHS/Aging-Disability",
  },

  // ================= Government =================
  {
    topic: "government", type: "hotline",
    name: "DC 311",
    slug: "dc-311",
    description: "One number for DC city services: report a pothole, missed trash pickup, a broken streetlight or noise, and track your request. Start with a photo in the app.",
    website: "https://311.dc.gov/", phone: "311",
    serviceArea: "Washington, DC",
    eligibility: "Residents, workers and visitors in DC.",
    howToApply: "Call 311 (from outside DC: 202-737-4404), any time. Or text NEW to 32311, use the DC311 app, or the online portal (live chat 8 AM–5:15 PM).",
    applyUrl: "https://311.dc.gov/",
    cost: { free: true, description: "Free" }, languages: EN, online: true, availability: ALWAYS,
    tags: ["city services", "pothole", "trash", "report a problem", "dc"],
    sourceUrl: "https://ouc.dc.gov/page/about-311",
  },

  // ================= Utilities =================
  {
    topic: "utilities", type: "program",
    name: "Lifeline phone and internet discount",
    slug: "lifeline-phone-internet-discount",
    description: "A federal discount of up to $9.25 a month on phone, internet or bundled service for households on SNAP, Medicaid and other programs, or with low income.",
    website: "https://www.lifelinesupport.org/", phone: "1-800-234-9473", email: "LifelineSupport@usac.org",
    serviceArea: "United States (Oregon and Texas run their own Lifeline sign-up)",
    eligibility: "You, your child or dependent take part in a program such as SNAP or Medicaid, or your household income is low enough.",
    howToApply: "Apply online, then contact a participating phone or internet company to get the discount. Help line: 1-800-234-9473, 7 days a week, 9 AM–9 PM ET.",
    applyUrl: "https://getinternet.gov/apply?id=nv_home",
    cost: { free: true, description: "Free to apply" }, languages: EN, online: true,
    availability: hours({ "monday-sunday": ["09:00", "21:00"] }),
    tags: ["phone bill", "internet", "discount", "snap", "medicaid", "lifeline"],
    sourceUrl: "https://www.lifelinesupport.org/",
  },

  // ================= Crisis =================
  {
    topic: "crisis", type: "hotline",
    name: "Crisis Text Line",
    slug: "crisis-text-line",
    description: "Prefer texting to talking? Text HOME to 741741 any time and a trained volunteer crisis counselor writes back. Free and confidential.",
    website: "https://www.crisistextline.org/", phone: "741741",
    serviceArea: "United States",
    eligibility: "Anyone in the U.S.",
    howToApply: "Text HOME to 741741 (Spanish: HOLA to 741741). You can also use web chat or WhatsApp from the website.",
    cost: { free: true, description: "Free (message and data rates may apply)" }, languages: EN_ES, online: true, availability: ALWAYS,
    tags: ["crisis", "text", "suicide prevention", "mental health", "24/7"],
    sourceUrl: "https://www.crisistextline.org/",
  },
];

run(seedResources({ resources: RESOURCES, label: "DMV batch 3" }));
