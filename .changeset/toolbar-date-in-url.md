---
'storybook-addon-mock-date': patch
---

The date picked in the toolbar now stays in the URL, so it survives a reload and travels with a shared link. The toolbar stored it as an ISO string, which Storybook leaves out of the URL because of its `:` and `.`; it now stores the date as epoch milliseconds, which `mockingDate` already accepts.
