import { beforeEach } from 'vitest';

declare module 'vitest' {
  // oxlint-disable-next-line typescript/consistent-type-definitions -- merges into Vitest's interface
  interface TaskMeta {
    setupHookRan?: boolean;
  }
}

// Vitest registers this for a file only when it runs the setup file for it.
beforeEach(({ task }) => {
  task.meta.setupHookRan = true;
});
