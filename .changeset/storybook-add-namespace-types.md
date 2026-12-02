---
'storybook-addon-mock-date': patch
---

Projects set up with `npx storybook add storybook-addon-mock-date` (or migrated to CSF 4 by the `csf-factories` codemod) now type-check. Both register the addon as `import * as storybookAddonMockDate from 'storybook-addon-mock-date/preview'` passed to `definePreview({ addons })`, which Storybook 11 accepts as is; with Storybook 10 it failed with TS2559 because the namespace shared no property with `PreviewAddon`. That form leaves the `mockingDate` parameter untyped; register `mockDate()` from the package root to get the types.
