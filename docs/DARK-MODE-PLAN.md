# Dark mode and personal colour: plan

- **Status:** agreed by the owner on 16 December 2026 ("Yes, include them").
  Steps 1 and 1b are released (ZEB-PLT-RN-060). Steps 2 and 3 are
  built (21 December 2026). Steps 4 and 5 are not started.
- **Date:** 16 December 2026, updated 21 December 2026
- **Built on:** branch `chat-translation` (`cca42f2`)

## What people get

In **Profile → Settings**, a new **Appearance** section. Visitors who aren't
signed in have no ☰ menu, so they get a small button beside the language
button in the top bar:

- **Light** (the default), **Dark**, or **Same as my device**.
- **Colour**: Zebron teal (the default), blue, cyan, purple, rose, orange,
  green or brown. These are the colours organizations already choose from.
  There is no free colour picker, so text always stays readable.

The choice is kept on the device. For signed-in people it is also kept on
their account and follows them to other devices.

## What stays the same

- The public homepage keeps Zebron's colours and stays light.
- An organization's own colours win on its pages (`/partner/org/...`). They
  stay light until step 5, including the organization's own Community.
- Emails, PDFs, certificates and prints stay light.
- Red, amber and green keep their meaning. In dark mode their pale
  backgrounds become deep ones of the same colour, because a pale red box on
  a dark page would glare.
- A page that isn't converted yet is shown fully light and teal, with its
  header and footer. A person in dark mode therefore sees the screen turn
  light when they open one, until that area is done.

## Order of work

| Step | Area | Files with colours |
| --- | --- | --- |
| 1 | Foundation, header, footer, menus, dialogs, Profile and Settings; RondConnect: feed, composer, post page, member profiles, People, My network, Groups, Market, Messages | about 70 |
| 1b | Companies, Services, Rewards and Notifications | 13 |
| 2 | Learning: Courses, Test Center, Coding Lab, career paths, live classes, documents | 53 |
| 3 | Public pages: Jobs, Resources, Bootcamps, Blog, Knowledge Center, search, tax calculator, Cameroon pages, support, sign-in, legal pages | 52 |
| 4 | Admin | 60 |
| 5 | Organization pages, including dark versions of the organizations' colours | 65 |

**Step 1b is part of the first release.** The RondConnect menu links to Companies and
Services, and the header links to Notifications. Without 1b, people in dark
mode would be sent to light pages from inside RondConnect.

Each step can be released on its own.

## How it works (for developers)

1. **One switch.** `AppearanceService` holds the mode and colour. It puts
   `zb-dark` and `zb-accent-<key>` on `<html>` only when the open page is in
   the list of converted areas. All other pages get neither class, so they
   can't be half dark. Adding an area means adding its path to the list.
2. **No flash.** A small script in `src/index.html`, like the existing
   `zb-installed` one, reads the device's choice and sets the classes before
   the first paint. It also works on server-rendered pages. A unit test
   keeps its list of paths the same as the service's.
3. **Saving.** `localStorage`, plus an `appearance` field on `users/{uid}`.
   That document is already read at sign-in, so there are no extra reads,
   and one write per change. The current rules already allow it.
4. **Grays and status colours.** Tailwind lets one shade have a value as text
   and another as background, so dark mode changes the `gray`, `slate` and
   status variables once, without editing pages. `bg-white` becomes the dark
   card colour and `text-white` stays white.
5. **Teal and navy.** Fixed colours (`text-[#007979]`) become named ones
   (`text-brand`) with `scripts/convert-colors.mjs`. This replaced the first
   idea of one override per class: dark mode, the person's colour and the
   organization's colour now set the same few variables.
6. **Two accent values.** Buttons keep the strong colour with white text.
   Links and icons on dark use a lighter version of the same colour.
7. **Material.** `color-scheme: dark` plus dark values for the tokens in
   `_zebron-material.scss` (dialogs, menus, dropdowns, form fields).

## Contrast

Calculated with candidate colours (WCAG AA asks for 4.5:1 for text):

| Check | Lowest of the 8 colours |
| --- | --- |
| White text on buttons | 5.02 (green) |
| Links on a white page | 5.02 (green) |
| Links on a dark page, card or raised panel | 6.58 (blue) |
| Links on a tinted box on a dark card | 5.12 (blue) |
| Links on a tinted box on a white page | **4.38 (green), 4.48 (orange): too low** |

The last row is fixed by using the darker shade for text on tinted boxes. A
unit test will check every colour in both modes. The pages themselves will
then be checked in the browser at phone and computer width.

## Merging with other branches

A branch that adds fixed colours to a converted page fails
`tests/unit/appearance.test.ts` after the merge. Run
`node scripts/convert-colors.mjs <file>` on the files it names.
