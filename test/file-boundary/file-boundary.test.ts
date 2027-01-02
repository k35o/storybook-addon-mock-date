import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

import { expect, it, onTestFinished } from 'vitest';

type TestResult = { status: string; meta: { setupHookRan?: boolean } };
type FileResult = { name: string; assertionResults: TestResult[] };
type JsonReport = { testResults: FileResult[] };

const run = promisify(execFile);
const config = fileURLToPath(new URL('./vitest.config.ts', import.meta.url));

// The stories pass whether or not the setup file ran, so look at what its hook
// left on each test instead of the result.
it('runs the setup file for every file when a page is shared', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'mock-date-'));
  onTestFinished(() => rm(dir, { recursive: true, force: true }));
  const outputFile = join(dir, 'report.json');

  await run('pnpm', [
    'exec',
    'vitest',
    'run',
    `--config=${config}`,
    '--reporter=json',
    `--outputFile=${outputFile}`,
  ]);

  const report = JSON.parse(await readFile(outputFile, 'utf8')) as JsonReport;
  const files = Object.fromEntries(
    report.testResults.map(({ name, assertionResults }) => [
      basename(name),
      assertionResults.map(({ status, meta }) => ({
        status,
        setupHookRan: meta.setupHookRan ?? false,
      })),
    ]),
  );
  const ran = [{ status: 'passed', setupHookRan: true }];
  expect(files).toEqual({
    'file-1.stories.tsx': ran,
    'file-2.stories.tsx': ran,
    'file-3.stories.tsx': ran,
    'file-4.stories.tsx': ran,
  });
}, 60_000);
