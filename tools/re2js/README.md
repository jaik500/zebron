# Stand-in for `re2js`

`@firebase/firestore` imports `re2js`, a 155 KB pattern engine, in the code
every Zebron page downloads at startup. Firestore uses it only for pattern
functions of *pipelines* (`like`, `regexContains`, `regexMatch`) evaluated on
the device. Zebron uses no pipelines, so this folder can replace it through
`overrides` in the root `package.json`.

It never answers a match: any use throws an error and writes it to the console.

- **Updating `firebase`:** run `npx vitest run tests/unit/re2js-stand-in.test.ts`.
  It fails when Firestore uses `re2js` for anything but those three functions.
  Then remove the override, or check the new use first.
- **Starting to use pipelines with patterns:** remove the override.
- **Going back:** delete the two `re2js` lines in `package.json`
  (`devDependencies`, `overrides`), this folder and the test, then run
  `npm install`.

Cloud Functions (`functions/`) have their own packages and do not use this.
