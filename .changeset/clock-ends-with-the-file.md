---
'storybook-addon-mock-date': patch
---

The mock no longer outlives a test file under `@storybook/addon-vitest`. Storybook tears a story down when the next one starts, so the clock of a file's last story stayed installed and, with `isolate: false`, leaked into the next file. A frozen `Date` also made Vitest's browser mode re-import the setup files under the URL it had used before, so the browser skipped them and the hooks they register (a screenshot taken in `afterEach`, say) silently stopped running from the third file on. The mock is now removed when the file ends. In the Storybook UI, the story on screen keeps its clock as before.
