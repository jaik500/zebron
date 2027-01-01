/**
 * Stand-in for the `re2js` package (155 KB in what every page downloads).
 * @firebase/firestore uses it only to evaluate the pattern functions of
 * Firestore *pipelines* (`like`, `regexContains`, `regexMatch`) on the
 * device. Zebron uses no pipelines, so this never runs. If it ever does, it
 * says so and fails: it never answers a match. See README.md.
 */
const MESSAGE =
  'Firestore pipeline patterns (like, regexContains, regexMatch) are not available in Zebron: re2js is replaced by tools/re2js. Remove the override in package.json to use them.';

export class RE2JS {
  constructor() {
    throw RE2JS.#refuse();
  }

  static compile() {
    throw RE2JS.#refuse();
  }

  /** Also in the console: Firestore catches the error and only logs a warning. */
  static #refuse() {
    console.error(MESSAGE);
    return new Error(MESSAGE);
  }
}
