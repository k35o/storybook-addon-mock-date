---
'storybook-addon-mock-date': patch
---

`@sinonjs/fake-timers` is updated to 15.5.0. `fake` accepts `'scheduler'`, which fakes `scheduler.postTask`, and an `Intl.DateTimeFormat` formatter in a mocked story formats an explicit falsy date such as `format(0)` as that date instead of the mocked instant.
