import { readFile, readdir, realpath } from 'node:fs/promises';
import { basename, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import { CoverageReport } from 'monocart-coverage-reports';
import ts from 'typescript';

const [layer, projectPath, rawPath] = process.argv.slice(2);
if (!['frontend', 'backend'].includes(layer) || !projectPath || !rawPath) {
  throw new Error('Использование: npm run coverage -- <frontend|backend> <репозиторий> <каталог исходных данных>');
}

const project = await realpath(projectPath);
const raw = resolve(rawPath);
const outputDir = resolve('coverage', layer);
const isApplicationSource = (path) =>
  /^src\/.*\.tsx?$/.test(path) && !/\.(?:d|spec)\.tsx?$/.test(path);

const report = new CoverageReport({
  name: `Хронос — ${layer}`,
  baseDir: project,
  outputDir,
  reports: ['v8', 'v8-json', 'console-summary', 'lcovonly'],
  sourceFilter: isApplicationSource,
  all: {
    dir: join(project, 'src'),
    filter: (path) => isApplicationSource(relative(project, path).replaceAll('\\', '/')),
    transformer: async (entry) => {
      const result = ts.transpileModule(entry.source, {
        fileName: basename(entry.url),
        compilerOptions: {
          jsx: ts.JsxEmit.ReactJSX,
          experimentalDecorators: true,
          target: ts.ScriptTarget.ES2022,
          sourceMap: true,
          inlineSources: true,
        },
      });
      entry.source = result.outputText;
      entry.sourceMap = JSON.parse(result.sourceMapText);
    },
  },
});

report.cleanCache();
if (layer === 'backend') {
  const distUrl = pathToFileURL(join(project, 'dist') + '/').href;
  report.options.entryFilter = ({ url }) => url.startsWith(distUrl);
  await report.addFromDir(raw);
} else {
  const sources = new Map();
  for (const file of (await readdir(raw)).filter((name) => name.endsWith('.json')).sort()) {
    const entries = JSON.parse(await readFile(join(raw, file), 'utf8'));
    for (const entry of entries) {
      const bundle = join(project, 'dist/assets', basename(new URL(entry.url).pathname));
      if (!sources.has(bundle)) sources.set(bundle, await readFile(bundle, 'utf8'));
      entry.url = pathToFileURL(bundle).href;
      entry.source = sources.get(bundle);
    }
    await report.add(entries);
  }
}

const result = await report.generate();
if (!result?.files.some((file) => file.summary.lines.covered > 0)) {
  throw new Error(`Отчёт ${layer} пуст. Проверьте запуск тестов и наличие sourcemaps.`);
}

const minimumLines = { frontend: 90, backend: 97 }[layer];
const { pct } = result.summary.lines;
if (typeof pct !== 'number' || pct < minimumLines) {
  throw new Error(`Покрытие строк ${layer} составило ${pct}%. Минимум: ${minimumLines}%.`);
}
