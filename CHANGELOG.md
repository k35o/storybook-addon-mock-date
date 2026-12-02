# v0.5.0 (Wed May 28 2025)

## 4.0.0

### Major Changes

- Support Storybook 11.

  - Requires Storybook 11: `peerDependencies.storybook` is now `^11.0.0-0`, which also accepts Storybook 11 prereleases. Stay on 3.x for Storybook 10.
  - Requires Node.js 22.12 or later (`engines.node` is `>=22.12.0`), matching Storybook 11's own requirement.
  - The toolbar's date picker now opens through `PopoverProvider` instead of `WithTooltip`, whose click trigger and interactive content Storybook 11 removes. It looks and behaves the same — click the clock icon to open it, press Escape or click outside to close it — and is announced as a dialog named "Mocked date".
  - CSF 4 (formerly CSF Next) is Storybook 11's default, so the README now leads with registering `mockDate()` in `.storybook/preview.ts` through `definePreview({ addons: [mockDate()] })`. Once `preview.ts` calls `definePreview`, Storybook ignores the preview annotations that addons register through `main.ts`, so a project registered only in `main.ts` silently runs without the mock. Keep the `main.ts` entry for the toolbar.

- `mockingDate` now freezes every API that reads the current time by default. When `fake` is omitted — the scalar form, the object form without `fake`, and the toolbar override — it defaults to `['Date', 'Temporal', 'Intl']` instead of `['Date']`, so `Temporal.Now` and zero-argument `Intl.DateTimeFormat#format` / `#formatToParts` return the mocked instant too. Scheduling APIs (`setTimeout`, `requestAnimationFrame`, …) stay opt-in.

  - Components that render the current time through `Temporal.Now` or a zero-argument `Intl.DateTimeFormat#format` now show the mocked instant instead of the real time, so their visual snapshots change.
  - While a story is mocked, `Intl.DateTimeFormat` is a wrapper from `@sinonjs/fake-timers`: formatters are not `instanceof Intl.DateTimeFormat`, subclasses lose their own methods, and `Intl` polyfills applied after the addon loads are not visible. Import polyfills above `storybook-addon-mock-date` in `.storybook/preview.ts`, or leave `'Intl'` out of `fake` for the stories that need the native formatter.
  - An explicit `fake` array still replaces the default: `fake: ['Date']` restores the previous behaviour for a story, and a story that adds timers such as `['Date', 'setTimeout']` keeps `Temporal` and `Intl` on the real clock until you list them.
  - Without `now`, a `fake` array of clock readers alone (`Date`, `Temporal`, `Intl`) no longer starts a clock at the epoch; the story runs on the real clock, as `{ fake: ['Date'] }` did before. Arrays that include a timer API still start the clock at the epoch.

- The object form of `mockingDate`, the package entry points, and the toolbar are tidied up for 4.0.

  - **The object form has three shapes**, and the type rejects everything else: `{ now, fake? }` freezes the clock at `now`; `{ fake: [...scheduling APIs] }` intercepts timers while the clock readers stay real; `{ disable }` opts a story out. `{ fake: ['Date'] }` without a `now` — which mocks nothing — is now a type error. The runtime is unchanged, so untyped CSF 3 stories behave as before. `ClockReader` and `SchedulingApi` are exported next to `FakeableTimer`.
  - **The helpers and types are exported from the package root only.** `storybook-addon-mock-date/preview` only default-exports the preview annotations — the named `beforeEach` and `initialGlobals` exports from 3.2.2 are gone, since Storybook 11 accepts the namespace import without them; import `advanceMockedTime`, `runAllMockedTimers`, `getMockedClock` and the types (`MockingDateParam`, `MockingDateConfig`, `MockingDateValue`, `FakeableTimer`, `TemporalInstantLike`) from `storybook-addon-mock-date`, where `mockDate()` comes from.
  - The toolbar's **Reset to real time** button is now **Clear override**: it drops the toolbar date and falls back to the story's own `mockingDate`, which is what it always did. A story that should run on the real clock uses `mockingDate: { disable: true }`.

- The mock now lives as long as the story. It is installed from a project-level `beforeEach` hook instead of a decorator and removed when Storybook tears the story down.

  - A mocked story no longer leaks its clock into the next one: the next story starts on the native `Date`, `Temporal`, `Intl` and timers, and installs its own mock only if it asks for one.
  - A story's own `beforeEach` hooks run after the addon's, so they already see the mocked time; `loaders` still run before it and see the real clock.
  - New `mockingDate: { disable: true }` runs a story on the real clock, ignoring any `mockingDate` inherited from the meta or preview level and any toolbar override. Use it for stories that fake timers themselves (`vi.useFakeTimers()` throws "Can't install fake timers twice" in a mocked story) or that render a library the mock breaks; `disable: false` turns the mock back on inside a disabled meta.
  - The annotations of the `/preview` entry carry a `beforeEach` hook instead of `decorators`. Projects that spread the entry into a plain-object `preview.ts` or register it through `definePreview` are unaffected.

- `advanceMockedTime` and `runAllMockedTimers` return a promise that resolves once the UI has committed and painted what the fired timers changed. `await` them to assert on the result on the next line without a hand-written `requestAnimationFrame` flush; a call without `await` still advances the clock right away, as in 3.x.

- A zero-delay `setTimeout` now runs on the real timer even when `setTimeout` is faked; only timeouts of at least 1 ms wait for `advanceMockedTime` / `runAllMockedTimers`. user-event, and Testing Library under Storybook's React renderer, wait on a zero-delay timeout inside every interaction and query, so with `setTimeout` faked, `userEvent` calls and `findBy*` / `waitFor` queries in `play` never resolved — in the Storybook UI and under `@storybook/addon-vitest` alike. `Date` still reads the mocked instant inside the callback. Code that defers work with a zero-delay timeout now runs it as a real browser would instead of staying frozen until the clock is advanced.

### Patch Changes

- `@sinonjs/fake-timers` is updated to 15.5.0. `fake` accepts `'scheduler'`, which fakes `scheduler.postTask`, and an `Intl.DateTimeFormat` formatter in a mocked story formats an explicit falsy date such as `format(0)` as that date instead of the mocked instant.

- The date picked in the toolbar now stays in the URL, so it survives a reload and travels with a shared link. The toolbar stored it as an ISO string, which Storybook leaves out of the URL because of its `:` and `.`; it now stores the date as epoch milliseconds, which `mockingDate` already accepts.

- Stories that fake `clearTimeout` no longer get stuck behind Storybook's loading spinner. Storybook arms its "preparing story" timer with the native `setTimeout` before the addon installs its clock and clears it once the story renders; the faked `clearTimeout` could not cancel that native timer, so it fired after the render and covered the story (seen when navigating to the story from the sidebar). The clock is now installed with `shouldClearNativeTimers`, which hands timers created before it to the native `clearTimeout`.

- Projects set up with `npx storybook add storybook-addon-mock-date` (or migrated to CSF 4 by the `csf-factories` codemod) now type-check. Both register the addon as `import * as storybookAddonMockDate from 'storybook-addon-mock-date/preview'` passed to `definePreview({ addons })`, which Storybook 11 accepts as is; with Storybook 10 it failed with TS2559 because the namespace shared no property with `PreviewAddon`. That form leaves the `mockingDate` parameter untyped; register `mockDate()` from the package root to get the types.

## 4.0.0-beta.0

### Major Changes

- Support Storybook 11.

  - Requires Storybook 11: `peerDependencies.storybook` is now `^11.0.0-0`, which also accepts Storybook 11 prereleases. Stay on 3.x for Storybook 10.
  - Requires Node.js 22.12 or later (`engines.node` is `>=22.12.0`), matching Storybook 11's own requirement.
  - The toolbar's date picker now opens through `PopoverProvider` instead of `WithTooltip`, whose click trigger and interactive content Storybook 11 removes. It looks and behaves the same — click the clock icon to open it, press Escape or click outside to close it — and is announced as a dialog named "Mocked date".
  - CSF Next is Storybook 11's default, so the README now leads with registering `mockDate()` in `.storybook/preview.ts` through `definePreview({ addons: [mockDate()] })`. Once `preview.ts` calls `definePreview`, Storybook ignores the preview annotations that addons register through `main.ts`, so a project registered only in `main.ts` silently runs without the mock. Keep the `main.ts` entry for the toolbar.

- `mockingDate` now freezes every API that reads the current time by default. When `fake` is omitted — the scalar form, the object form without `fake`, and the toolbar override — it defaults to `['Date', 'Temporal', 'Intl']` instead of `['Date']`, so `Temporal.Now` and zero-argument `Intl.DateTimeFormat#format` / `#formatToParts` return the mocked instant too. Scheduling APIs (`setTimeout`, `requestAnimationFrame`, …) stay opt-in.

  - Components that render the current time through `Temporal.Now` or a zero-argument `Intl.DateTimeFormat#format` now show the mocked instant instead of the real time, so their visual snapshots change.
  - While a story is mocked, `Intl.DateTimeFormat` is a wrapper from `@sinonjs/fake-timers`: a falsy date argument such as `0` formats the mocked instant instead of the epoch, formatters are not `instanceof Intl.DateTimeFormat`, subclasses lose their own methods, and `Intl` polyfills applied after the addon loads are not visible. Import polyfills above `storybook-addon-mock-date` in `.storybook/preview.ts`, or leave `'Intl'` out of `fake` for the stories that need the native formatter.
  - An explicit `fake` array still replaces the default: `fake: ['Date']` restores the previous behaviour for a story, and a story that adds timers such as `['Date', 'setTimeout']` keeps `Temporal` and `Intl` on the real clock until you list them.
  - Without `now`, a `fake` array of clock readers alone (`Date`, `Temporal`, `Intl`) no longer starts a clock at the epoch; the story runs on the real clock, as `{ fake: ['Date'] }` did before. Arrays that include a timer API still start the clock at the epoch.

- The object form of `mockingDate`, the package entry points, and the toolbar are tidied up for 4.0.

  - **The object form has three shapes**, and the type rejects everything else: `{ now, fake? }` freezes the clock at `now`; `{ fake: [...scheduling APIs] }` intercepts timers while the clock readers stay real; `{ disable }` opts a story out. `{ fake: ['Date'] }` without a `now` — which mocks nothing — is now a type error. The runtime is unchanged, so untyped CSF 3 stories behave as before. `ClockReader` and `SchedulingApi` are exported next to `FakeableTimer`.
  - **The helpers and types are exported from the package root only.** `storybook-addon-mock-date/preview` is the preview-annotations entry (`beforeEach`, `initialGlobals`); import `advanceMockedTime`, `runAllMockedTimers`, `getMockedClock` and the types (`MockingDateParam`, `MockingDateConfig`, `MockingDateValue`, `FakeableTimer`, `TemporalInstantLike`) from `storybook-addon-mock-date`, where `mockDate()` comes from.
  - The toolbar's **Reset to real time** button is now **Clear override**: it drops the toolbar date and falls back to the story's own `mockingDate`, which is what it always did. A story that should run on the real clock uses `mockingDate: { disable: true }`.

- The mock now lives as long as the story. It is installed from a project-level `beforeEach` hook instead of a decorator and removed when Storybook tears the story down.

  - A mocked story no longer leaks its clock into the next one: the next story starts on the native `Date`, `Temporal`, `Intl` and timers, and installs its own mock only if it asks for one.
  - A story's own `beforeEach` hooks run after the addon's, so they already see the mocked time; `loaders` still run before it and see the real clock.
  - New `mockingDate: { disable: true }` runs a story on the real clock, ignoring any `mockingDate` inherited from the meta or preview level and any toolbar override. Use it for stories that fake timers themselves (`vi.useFakeTimers()` throws "Can't install fake timers twice" in a mocked story) or that render a library the mock breaks; `disable: false` turns the mock back on inside a disabled meta.
  - The annotations of the `/preview` entry carry a `beforeEach` hook instead of `decorators`. Projects that spread the entry into a plain-object `preview.ts` or register it through `definePreview` are unaffected.

- `advanceMockedTime` and `runAllMockedTimers` return a promise that resolves once the UI has committed and painted what the fired timers changed. `await` them to assert on the result on the next line without a hand-written `requestAnimationFrame` flush; a call without `await` still advances the clock right away, as in 3.x.

- A zero-delay `setTimeout` now runs on the real timer even when `setTimeout` is faked; only timeouts of at least 1 ms wait for `advanceMockedTime` / `runAllMockedTimers`. user-event, and Testing Library under Storybook's React renderer, wait on a zero-delay timeout inside every interaction and query, so with `setTimeout` faked, `userEvent` calls and `findBy*` / `waitFor` queries in `play` never resolved — in the Storybook UI and under `@storybook/addon-vitest` alike. `Date` still reads the mocked instant inside the callback. Code that defers work with a zero-delay timeout now runs it as a real browser would instead of staying frozen until the clock is advanced.

### Patch Changes

- Stories that fake `clearTimeout` no longer get stuck behind Storybook's loading spinner. Storybook arms its "preparing story" timer with the native `setTimeout` before the addon installs its clock and clears it once the story renders; the faked `clearTimeout` could not cancel that native timer, so it fired after the render and covered the story (seen when navigating to the story from the sidebar). The clock is now installed with `shouldClearNativeTimers`, which hands timers created before it to the native `clearTimeout`.

- Projects set up with `npx storybook add storybook-addon-mock-date` (or migrated by the CSF Next codemod) now type-check. Both register the addon as `import * as storybookAddonMockDate from 'storybook-addon-mock-date/preview'` passed to `definePreview({ addons })`, which failed with TS2559 because the namespace shared no property with `PreviewAddon`. The `/preview` entry now also exports its annotations by name (`beforeEach` and `initialGlobals`). That form still leaves the `mockingDate` parameter untyped; register `mockDate()` from the package root to get the types.

## 3.2.1

### Patch Changes

- Drop the runtime `storybook/internal/csf` import from the factory entry. `definePreviewAddon` is an identity function at runtime, and importing it as a value made consumer Vite dependency optimization prebundle a copy of Storybook internals into the addon chunk, which caused stories to time out randomly under Storybook's vitest browser mode in `storybook-addon-determinism` (which shares this entry structure). The factory now borrows the `PreviewAddon` type only and returns the `/preview` annotations as-is; no API change.

## 3.2.0

### Minor Changes

- Add CSF factories (CSF Next) support: the package root now exports a `definePreviewAddon` factory, so the addon can be registered with `definePreview({ addons: [mockDate()] })` and the `mockingDate` parameter and global are type-checked in `preview.meta()` / `meta.story()`. The root entry also re-exports `advanceMockedTime` / `runAllMockedTimers` / `getMockedClock`, sharing the clock with the `/preview` entry.

- Add opt-in faking of `Temporal` and `Intl.DateTimeFormat`, and accept Temporal values as the mocked instant.

  - `fake: ['Date', 'Temporal']` freezes the `Temporal.Now` namespace in browsers with native `Temporal` (Chrome/Edge 144+, Firefox 139+, Node.js 26+); `fake: ['Date', 'Intl']` routes zero-argument `Intl.DateTimeFormat#format` / `#formatToParts` — which read the system clock directly rather than going through `Date.now` — through the mocked clock.
  - Requested APIs that don't exist in the environment (e.g. no native `Temporal` in Safari yet) are now skipped instead of throwing, so a story can list `'Temporal'` without breaking on browsers that lack it.
  - `mockingDate` (and the object form's `now`) now also accepts a `Temporal.Instant` / `Temporal.ZonedDateTime` — any object carrying `epochMilliseconds`, exported as the `TemporalInstantLike` type.
  - The redundant `@types/sinonjs__fake-timers` devDependency is gone; `@sinonjs/fake-timers` ships its own types, including `'Temporal'` and `'Intl'` in `FakeMethod`.

  The default `fake` set is unchanged (`['Date']`) — fully backwards compatible.

## 3.1.1

### Patch Changes

- Switch release automation from changesets/action to [pnpm-release-action](https://github.com/k35o/pnpm-release-action) (pnpm built-in release management). No runtime changes.

## 3.1.0

### Minor Changes

- [#88](https://github.com/k35o/storybook-addon-mock-date/pull/88) [`d61c7ce`](https://github.com/k35o/storybook-addon-mock-date/commit/d61c7ce1d605919a03e07c3406b875c5ba6a3c53) Thanks [@k35o](https://github.com/k35o)! - Add opt-in faking of timers beyond `Date`, plus `play`-time clock controls.

  The `mockingDate` parameter now accepts an object form alongside the existing scalar:

  ```ts
  parameters: {
    mockingDate: {
      now: '2024-01-01T00:00:00',
      fake: ['Date', 'setTimeout', 'requestAnimationFrame', 'performance'],
    },
  }
  ```

  `fake` maps directly to [`@sinonjs/fake-timers`' `toFake`](https://github.com/sinonjs/fake-timers#var-clock--faketimersinstallconfig), so timer-driven UI — auto-dismissing toasts, debounced inputs, countdowns, count-ups, JS-driven animations — can be frozen for deterministic snapshots and visual regression tests, not just components that read `Date`. When `fake` is omitted it defaults to `['Date']`.

  To reach a settled "after" state (a dismissed toast, a finished count-up, an elapsed countdown), three helpers are now exported from `storybook-addon-mock-date/preview` for use inside a story's `play` — advancing has to happen after mount, once the component has registered its timers:

  - `advanceMockedTime(ms)` — advance the clock, running any timers scheduled within the window
  - `runAllMockedTimers()` — drain every scheduled timer
  - `getMockedClock()` — the raw clock, as an escape hatch

  Fully backwards compatible: the scalar `mockingDate` (a `Date`, a millisecond timestamp, or an ISO string) and the toolbar override behave exactly as before and still fake only `Date`.

## 3.0.3

### Patch Changes

- [#82](https://github.com/k35o/storybook-addon-mock-date/pull/82) [`645e2b4`](https://github.com/k35o/storybook-addon-mock-date/commit/645e2b460cde024cac5634c38dc2de5161794ce8) Thanks [@k35o](https://github.com/k35o)! - Ship root-level `preview.js` / `manager.js` shims so the addon resolves when
  registered by absolute path.

  Storybook resolves an addon entry such as
  `getAbsolutePath('storybook-addon-mock-date')` as a filesystem path
  (`<dir>/preview`, `<dir>/manager`), which bypasses the `package.json`
  `exports` map. Because the package only exposed `./preview` and `./manager`
  through `exports` and shipped no physical files at the package root, that
  resolution failed and Storybook skipped the addon with
  `Could not resolve addon ... skipping. Is it installed?`. The mocked `Date`
  decorator was then never applied (notably under `@storybook/addon-vitest`).

  Following the convention of the official addons (`@storybook/addon-a11y`
  etc.), the package now ships root `preview.js` / `manager.js` re-export shims
  pointing at `./dist`, so both the absolute-path form and the bare specifier
  (`'storybook-addon-mock-date'`) resolve correctly.

## 3.0.2

### Patch Changes

- [#55](https://github.com/k35o/storybook-addon-mock-date/pull/55) [`347cdb7`](https://github.com/k35o/storybook-addon-mock-date/commit/347cdb7798ae36eb6d5410010caa238b64b5b2f0) Thanks [@k35o](https://github.com/k35o)! - Fix the mocked clock leaking into stories that have no `mockingDate`.

  When switching from a story with `mockingDate` to a story where the
  parameter is undefined (no story / meta / preview / global value), the
  decorator used to call `clock.setSystemTime(now)` with a `now` captured
  at module load. The fake `Date` stayed installed and froze at that
  captured value, so subsequent `new Date()` calls returned a stale time
  instead of the real one.

  The decorator now calls `clock.uninstall()` and clears the cached
  reference in that path, restoring the native `Date`.

- [#57](https://github.com/k35o/storybook-addon-mock-date/pull/57) [`8cd84c0`](https://github.com/k35o/storybook-addon-mock-date/commit/8cd84c098e5a06a4c6fd7b4dbb86ca2799b4ce57) Thanks [@k35o](https://github.com/k35o)! - Lower the `engines.node` requirement back to `>=22.0.0` so consumers
  running on the current Node.js maintenance LTS (22.x, supported until
  April 2027) can install the addon without warnings.

  This addon's published code is browser-only (Storybook preview and
  manager bundles) and uses no Node.js APIs at runtime. Storybook 10
  itself only requires Node 20+, so 22 is comfortably within range.
  The repository's own development environment is still pinned to Node
  24 via `mise.toml` and CI, which is independent of this constraint.

## 3.0.1

### Patch Changes

- [#47](https://github.com/k35o/storybook-addon-mock-date/pull/47) [`e84f2e1`](https://github.com/k35o/storybook-addon-mock-date/commit/e84f2e114a0954567fb5469dca8948a0b83eca04) Thanks [@k35o](https://github.com/k35o)! - Fix the addon catalog metadata so the package can be discovered and
  categorised on storybook.js.org/addons.

  - Reorder `keywords` so that `storybook-addon` is the first entry
    (the catalog requires this) and add `data-state` as the category
    keyword. Also include searchable terms (`mocking`, `date`, `time`,
    `fake-timers`).
  - Drop `storybook.supportedFrameworks: ["supported-frameworks"]`,
    which was the literal placeholder string from the addon-kit
    template and confused the catalog parser. The decorator is
    renderer-agnostic, so omitting the field reflects reality.
  - Replace the addon-kit placeholder GIF in `storybook.icon` with a
    custom clock icon committed at `.github/icon.png`.
  - Tighten the package `description` from "Storybook addon to mocking
    date" to "Storybook addon that mocks the JavaScript Date for
    individual stories.".

## 3.0.0

### Major Changes

- [#44](https://github.com/k35o/storybook-addon-mock-date/pull/44) [`f1af2d7`](https://github.com/k35o/storybook-addon-mock-date/commit/f1af2d7a76d216e134d72da1789a59431a888153) Thanks [@k35o](https://github.com/k35o)! - Switch the bundler from `tsup` to `vp pack` (powered by `tsdown`) and bump
  `@vitejs/plugin-react` to 6.0.1 with `vite` 8.0.10. The published bundle
  output keeps the same shape (`dist/preview.js` + `dist/preview.d.ts`).

  `@sinonjs/fake-timers` is now declared in `dependencies` and externalized
  from the bundle, so consumers receive upstream patches directly and the
  addon ships ~140 kB lighter.

  The previously broken `"."` export entry (which pointed at a `dist/index.js`
  that the build never emitted) has been removed from `package.json`.

- [#44](https://github.com/k35o/storybook-addon-mock-date/pull/44) [`f1af2d7`](https://github.com/k35o/storybook-addon-mock-date/commit/f1af2d7a76d216e134d72da1789a59431a888153) Thanks [@k35o](https://github.com/k35o)! - Drop the legacy manager surface and addon-kit scaffolding leftovers.

  - The `./manager` subpath export and the `dist/manager.js` bundle have
    been removed. The previous manager entry only registered the addon
    with an empty callback (`addons.register(ADDON_ID, () => {})`), so it
    never contributed any UI or behaviour. Storybook 10's addon loader
    resolves `<name>/manager` via the package's `exports` map and
    gracefully no-ops when that export is missing, which matches the
    `peerDependencies.storybook: ^10.0.0` range this addon already
    declares.
  - The root `manager.js` and `preview.js` bridge files have also been
    removed. Storybook 10 reads the `./preview` entry from `exports`
    directly and no longer needs the legacy root bridges.

- [#35](https://github.com/k35o/storybook-addon-mock-date/pull/35) [`d6a7176`](https://github.com/k35o/storybook-addon-mock-date/commit/d6a7176017668390a8b375dda85c07966a8c2a71) Thanks [@k35o](https://github.com/k35o)! - Bump minimum Node.js requirement to `>=24.13.0` (was `>=22.0.0`) and update `packageManager` to `pnpm@10.33.2`.

  Development environment is now pinned via `mise.toml`, and the pnpm workspace adds `blockExoticSubdeps` and `verifyDepsBeforeRun` for safer installs. CI workflows were consolidated behind a shared composite action and a new typecheck job runs on pull requests.

### Minor Changes

- [#46](https://github.com/k35o/storybook-addon-mock-date/pull/46) [`e74cbe9`](https://github.com/k35o/storybook-addon-mock-date/commit/e74cbe9d01c4912d909d65a503ee6fdfe871b8d0) Thanks [@k35o](https://github.com/k35o)! - Add a toolbar override and accept ISO 8601 strings for `mockingDate`.

  - A new clock icon in the Storybook toolbar opens a date/time picker
    that writes to a global `mockingDate` value. The decorator now
    honours `globals.mockingDate` first and falls back to
    `parameters.mockingDate`, so the toolbar can override any story
    without editing source.
  - `parameters.mockingDate` and the toolbar both accept a `string` in
    addition to `Date` and `number`. Strings are parsed with
    `new Date(value)`, so anything `Date` understands works (e.g.
    `'2024-01-01'`, `'2024-01-01T00:00:00Z'`).

  The `./manager` subpath export and the `dist/manager.js` bundle have
  been re-introduced to host the toolbar entry point.

  If you want the date mocking without the toolbar icon, you can opt into
  "decorator-only" mode by importing the preview entry directly from
  `.storybook/preview.ts` and leaving `'storybook-addon-mock-date'` out of
  your `.storybook/main.ts` `addons` list. The README's "Disabling the
  toolbar" section walks through the snippet.

## 2.0.0

### Major Changes

- [#31](https://github.com/k35o/storybook-addon-mock-date/pull/31) [`d50dc60`](https://github.com/k35o/storybook-addon-mock-date/commit/d50dc60a6e5fad20c18abc2e8b68fa5dc525fab8) Thanks [@k35o](https://github.com/k35o)! - Migrate to Storybook 10 (next version)
  - Update Storybook packages to next version
  - Modernize build configuration with ESM-only output
  - Remove unused addons (addon-links, addon-icons)
  - Update peerDependencies to require Storybook ^10.0.0
  - Simplify package exports and build configuration
  - Migrate configuration files to TypeScript

### Patch Changes

- [#29](https://github.com/k35o/storybook-addon-mock-date/pull/29) [`4a35629`](https://github.com/k35o/storybook-addon-mock-date/commit/4a3562916ed8f04d7d7c126864ffc85d3017c543) Thanks [@k35o](https://github.com/k35o)! - Migrate package manager from npm to pnpm for improved dependency management

- [#32](https://github.com/k35o/storybook-addon-mock-date/pull/32) [`1d6257c`](https://github.com/k35o/storybook-addon-mock-date/commit/1d6257cbbafd81cbe6b851ae341ce30c1a9c3a93) Thanks [@k35o](https://github.com/k35o)! - Relax Node.js version requirement from 24.4.1 to >=22.0.0 for better compatibility

## 1.0.2

### Patch Changes

- [#26](https://github.com/k35o/storybook-addon-mock-date/pull/26) [`55d3fe1`](https://github.com/k35o/storybook-addon-mock-date/commit/55d3fe159bc92a731dfe31fad2bcae1ebbf04ec3) Thanks [@k35o](https://github.com/k35o)! - Migrate to npm OIDC authentication for secure publishing

## 1.0.1

### Patch Changes

- [#23](https://github.com/k35o/storybook-addon-mock-date/pull/23) [`5696b1b`](https://github.com/k35o/storybook-addon-mock-date/commit/5696b1b855ac2316adbe470b30e86f648898b3f5) Thanks [@KuSh](https://github.com/KuSh)! - Move util to dev dependencies

- [#24](https://github.com/k35o/storybook-addon-mock-date/pull/24) [`30853cc`](https://github.com/k35o/storybook-addon-mock-date/commit/30853cc2c2fb356912c02919cf0588da79fe13a0) Thanks [@KuSh](https://github.com/KuSh)! - Upgrade to stable storybook 9

## 1.0.0

### Major Changes

- [#20](https://github.com/k35o/storybook-addon-mock-date/pull/20) [`f399c4e`](https://github.com/k35o/storybook-addon-mock-date/commit/f399c4e53c3bdbf07efd2a0a3ebc01f3872c0d71) Thanks [@k35o](https://github.com/k35o)! - Major Release

#### 🚀 Enhancement

- feat: Port addon to Storybook 9 [#11](https://github.com/k35o/storybook-addon-mock-date/pull/11) ([@Sidnioulz](https://github.com/Sidnioulz) [@k35o](https://github.com/k35o))
- consider situations where mockingdate is not set [#7](https://github.com/k35o/storybook-addon-mock-date/pull/7) ([@k35o](https://github.com/k35o))

#### 🐛 Bug Fix

- update vesion [#14](https://github.com/k35o/storybook-addon-mock-date/pull/14) ([@k35o](https://github.com/k35o))
- empty [#9](https://github.com/k35o/storybook-addon-mock-date/pull/9) ([@k35o](https://github.com/k35o))
- add write contents persissions [#8](https://github.com/k35o/storybook-addon-mock-date/pull/8) ([@k35o](https://github.com/k35o))
- Update README.md [#5](https://github.com/k35o/storybook-addon-mock-date/pull/5) ([@alexwalpole](https://github.com/alexwalpole) [@k35o](https://github.com/k35o))

#### ⚠️ Pushed to `main`

- add contetns write permissions ([@k35o](https://github.com/k35o))
- node version by package.json ([@k35o](https://github.com/k35o))
- ndoe 22 ([@k35o](https://github.com/k35o))

#### Authors: 3

- Alex Walpole ([@alexwalpole](https://github.com/alexwalpole))
- k8o ([@k35o](https://github.com/k35o))
- Steve Dodier-Lazaro ([@Sidnioulz](https://github.com/Sidnioulz))

---

# v0.4.1 (Wed Apr 03 2024)

#### 🐛 Bug Fix

- patch [#3](https://github.com/k35o/storybook-addon-mock-date/pull/3) ([@k35o](https://github.com/k35o))
- patch [#2](https://github.com/k35o/storybook-addon-mock-date/pull/2) ([@k35o](https://github.com/k35o))

#### Authors: 1

- k8o ([@k35o](https://github.com/k35o))

---

# v0.4.0 (Wed Apr 03 2024)

#### 🚀 Enhancement

- v0.1.0 [#1](https://github.com/k35o/storybook-addon-mock-date/pull/1) ([@k35o](https://github.com/k35o))

#### ⚠️ Pushed to `main`

- update readme ([@k35o](https://github.com/k35o))
- comment out Tool ([@k35o](https://github.com/k35o))
- mock date by parameters ([@k35o](https://github.com/k35o))
- remove extra file ([@k35o](https://github.com/k35o))
- remove initial stories ([@k35o](https://github.com/k35o))
- add @storybook/icons to dev deps ([@k35o](https://github.com/k35o))
- regenerate package-lock.json ([@k35o](https://github.com/k35o))
- project setup ([@k35o](https://github.com/k35o))
- Initial commit ([@k35o](https://github.com/k35o))

#### Authors: 1

- k8o ([@k35o](https://github.com/k35o))
