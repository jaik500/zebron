# office-converter

PowerPoint (.pptx, .ppt) to PDF for **My documents**, with LibreOffice. A
private Cloud Run service in us-central1, called only by the Cloud Function
`convertPresentation` (`functions/src/document-convert.ts`).

- `POST /convert?kind=pptx` with the file as the body. The answer is the PDF,
  or 422 `{ "reason": "unreadable" }`.
- Files come from people and are not trusted: the service has its own identity
  **without any role**, does not run as root, converts one file at a time,
  has macros and linked content off, and stops after 110 seconds.
- Nothing is kept: each file is in a temporary folder that is always removed.
- Nothing runs, or costs, while nobody converts (`--min-instances 0`).

Deploy to staging first, then production. Without `--apply` it only shows the
commands:

    node services/office-converter/deploy.mjs zebron-staging --apply

Tests (without LibreOffice): `tests/unit/office-converter.test.ts`.
