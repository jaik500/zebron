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
