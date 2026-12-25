import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { test as base } from '@playwright/test';

export { expect } from '@playwright/test';

export const test = base.extend({
  page: async ({ page, browserName, baseURL }, use, testInfo) => {
    const coverageDir = process.env.HRONOS_UI_COVERAGE_DIR;
    if (!coverageDir || browserName !== 'chromium') {
      await use(page);
      return;
    }

    await page.coverage.startJSCoverage({ resetOnNavigation: false });
    try {
      await use(page);
    } finally {
      if (testInfo.status === 'passed') {
        if (!baseURL) throw new Error('Для покрытия UI требуется baseURL');
        const origin = new URL(baseURL).origin;
        const coverage = await page.coverage.stopJSCoverage();
        const entries = coverage
          .filter(({ url }) => url.startsWith(`${origin}/assets/`))
          .map(({ url, functions }) => ({ url, functions }));
        await mkdir(coverageDir, { recursive: true });
        await writeFile(join(coverageDir, `${testInfo.testId}-${testInfo.retry}.json`), JSON.stringify(entries));
      }
    }
  },
});
