/**
 * Checks for Apply on Zebron (job-applications.ts), kept free of Firebase
 * so the unit tests can run them (tests/unit/job-applications.test.ts).
 */

/** PDF, Word (.docx) and older Word (.doc). Keep in step with storage.rules. */
export const APPLICATION_FILE_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/msword",
];

export const MAX_APPLICATION_FILE_BYTES = 5 * 1024 * 1024;
export const MAX_COVER_LETTER_LENGTH = 5000;

export interface ApplicationFile {
  path: string;
  name: string;
}

export interface ApplicationInput {
  jobId: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  coverLetter: string;
  cv: ApplicationFile;
  coverLetterFile: ApplicationFile | null;
}

/** Storage folder for one person's files for one job. */
export function applicationFolder(uid: string, jobId: string): string {
  return `jobApplications/${uid}/${jobId}/`;
}

function text(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function file(value: unknown, folder: string): ApplicationFile | null | "bad" {
  if (value === null || value === undefined) return null;
  if (typeof value !== "object") return "bad";
  const item = value as { path?: unknown; name?: unknown };
  const path = text(item.path, 400);
  const name = text(item.name, 200);
  if (!name || !path.startsWith(folder) || path.slice(folder.length).includes("/") || path.includes("..")) {
    return "bad";
  }
  return { path, name };
}

/** Checks what the browser sent. */
export function checkApplicationInput(
  data: unknown,
  uid: string,
): { ok: true; value: ApplicationInput } | { ok: false; error: string } {
  const input = (data && typeof data === "object" ? data : {}) as Record<string, unknown>;
  const jobId = text(input["jobId"], 120);
  if (!jobId || !/^[A-Za-z0-9_-]+$/.test(jobId)) {
    return { ok: false, error: "Choose a job to apply for." };
  }
  const name = text(input["name"], 120);
  if (name.length < 2) {
    return { ok: false, error: "Enter your full name." };
  }
  const email = text(input["email"], 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: "Enter a valid email address." };
  }
  const coverLetterRaw = typeof input["coverLetter"] === "string" ? input["coverLetter"].trim() : "";
  if (coverLetterRaw.length > MAX_COVER_LETTER_LENGTH) {
    return { ok: false, error: `Keep the cover letter under ${MAX_COVER_LETTER_LENGTH} characters, or attach it as a file.` };
  }
  const folder = applicationFolder(uid, jobId);
  const cv = file(input["cv"], folder);
  if (cv === null || cv === "bad") {
    return { ok: false, error: "Attach your CV (PDF or Word, up to 5 MB)." };
  }
  const coverLetterFile = file(input["coverLetterFile"], folder);
  if (coverLetterFile === "bad") {
    return { ok: false, error: "Your cover letter file couldn't be read. Please choose it again." };
  }
  if (coverLetterFile && coverLetterFile.path === cv.path) {
    return { ok: false, error: "Choose a different file for the cover letter." };
  }
  return {
    ok: true,
    value: {
      jobId,
      name,
      email,
      phone: text(input["phone"], 30),
      city: text(input["city"], 80),
      coverLetter: coverLetterRaw,
      cv,
      coverLetterFile,
    },
  };
}

// ---------------------------------------------------------------------------
// Reviewing applications and interviews
// ---------------------------------------------------------------------------

export const APPLICATION_STATUSES = ["new", "reviewing", "shortlisted", "interview", "offer", "hired", "rejected"] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const INTERVIEW_MODES = ["in-person", "video", "phone"] as const;
export type InterviewMode = (typeof INTERVIEW_MODES)[number];

export interface InterviewInput {
  startsAt: number;
  minutes: number;
  mode: InterviewMode;
  place: string;
  link: string;
  message: string;
  /** How the candidate reaches the employer (email or phone), optional. */
  contact: string;
  timeZone: string;
}

/** True for an IANA time zone this runtime knows ("Africa/Douala"). */
export function validTimeZone(zone: string): boolean {
  if (!zone || zone.length > 64) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

/** Checks the interview a reviewer schedules. `now` is for tests. */
export function checkInterviewInput(
  data: unknown,
  now = Date.now(),
): { ok: true; value: InterviewInput } | { ok: false; error: string } {
  const input = (data && typeof data === "object" ? data : {}) as Record<string, unknown>;
  const startsAt = typeof input["startsAt"] === "number" ? Math.round(input["startsAt"]) : NaN;
  if (!Number.isFinite(startsAt) || startsAt < now - 5 * 60 * 1000 || startsAt > now + 366 * 86400000) {
    return { ok: false, error: "Choose a date and time in the coming year." };
  }
  const minutes = typeof input["minutes"] === "number" ? Math.round(input["minutes"]) : NaN;
  if (!Number.isFinite(minutes) || minutes < 10 || minutes > 480) {
    return { ok: false, error: "Choose a length between 10 minutes and 8 hours." };
  }
  const mode = String(input["mode"] ?? "") as InterviewMode;
  if (!INTERVIEW_MODES.includes(mode)) {
    return { ok: false, error: "Choose in person, video or phone." };
  }
  const place = text(input["place"], 300);
  const link = text(input["link"], 500);
  if (mode === "in-person" && place.length < 3) {
    return { ok: false, error: "Give the address of the interview." };
  }
  if (mode === "video" && !/^https:\/\/\S+$/i.test(link)) {
    return { ok: false, error: "Give the video call link (starting with https://)." };
  }
  const timeZone = text(input["timeZone"], 64);
  if (!validTimeZone(timeZone)) {
    return { ok: false, error: "Your device's time zone couldn't be read. Reload the page and try again." };
  }
  return {
    ok: true,
    value: {
      startsAt,
      minutes,
      mode,
      place: mode === "video" ? "" : place,
      link: mode === "video" ? link : "",
      message: text(input["message"], 2000),
      contact: text(input["contact"], 200),
      timeZone,
    },
  };
}

/** "Tuesday, 5 January 2027 at 10:00 (Africa/Douala)". */
export function interviewWhen(startsAt: number, timeZone: string): string {
  const date = new Intl.DateTimeFormat("en-GB", { timeZone, weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(startsAt);
  const time = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(startsAt);
  return `${date} at ${time} (${timeZone})`;
}

/** Where the interview happens, in one line. */
export function interviewWhere(interview: Pick<InterviewInput, "mode" | "place" | "link">): string {
  if (interview.mode === "video") return `Video call: ${interview.link}`;
  if (interview.mode === "phone") return interview.place ? `Phone call: ${interview.place}` : "Phone call: we'll call you on the number in your application";
  return `In person: ${interview.place}`;
}

function calendarStamp(millis: number): string {
  return new Date(millis).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/** A Google Calendar "add event" link for the interview. */
export function googleCalendarUrl(title: string, employer: string, interview: InterviewInput): string {
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `Interview: ${title} (${employer})`,
    dates: `${calendarStamp(interview.startsAt)}/${calendarStamp(interview.startsAt + interview.minutes * 60000)}`,
    details: [interviewWhere(interview), interview.message].filter(Boolean).join("\n\n"),
    location: interview.mode === "video" ? interview.link : interview.place,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/** Subject and plain text of the one interview email (invitation or change). */
export function interviewEmail(
  name: string,
  title: string,
  employer: string,
  interview: InterviewInput,
  changed: boolean,
  siteUrl: string,
): { subject: string; text: string } {
  const lines = [
    `Hello ${name},`,
    "",
    changed
      ? `Your interview for ${title} at ${employer} has changed. Here are the new details.`
      : `${employer} would like to interview you for ${title}.`,
    "",
    `When: ${interviewWhen(interview.startsAt, interview.timeZone)}`,
    `Length: ${interview.minutes} minutes`,
    interviewWhere(interview),
  ];
  if (interview.message) lines.push("", interview.message);
  lines.push(
    "",
    `Add it to your calendar: ${googleCalendarUrl(title, employer, interview)}`,
    `Your applications (with a calendar file for Apple and Outlook calendars): ${siteUrl}/jobs/applications`,
    "",
    interview.contact
      ? `Questions, or can't make it? Contact: ${interview.contact}`
      : "If you can't make it, let the employer know as soon as possible.",
    "",
    "The Zebron team",
  );
  return {
    subject: `${changed ? "Interview changed" : "Interview invitation"}: ${title}`,
    text: lines.join("\n"),
  };
}
