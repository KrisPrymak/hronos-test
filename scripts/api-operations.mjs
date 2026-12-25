import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const { API_BASE_URL, HRONOS_API_OPERATIONS_LOG } = process.env;
if (!API_BASE_URL || !HRONOS_API_OPERATIONS_LOG) {
  throw new Error('Для сверки маршрутов нужны API_BASE_URL и HRONOS_API_OPERATIONS_LOG');
}

const response = await fetch(new URL('/api-json', API_BASE_URL));
if (!response.ok) throw new Error(`OpenAPI вернул HTTP ${response.status}`);
const spec = await response.json();
const methods = new Set(['get', 'post', 'put', 'patch', 'delete']);
const operations = Object.entries(spec.paths).flatMap(([path, item]) =>
  Object.keys(item).filter((key) => methods.has(key)).map((method) => {
    const segments = path.split('/');
    const dynamic = segments.filter((segment) => /^\{\w+\}$/.test(segment)).length;
    const matcher = new RegExp('^' + segments.map((segment) =>
      /^\{\w+\}$/.test(segment) ? '[^/]+' : segment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
    ).join('/') + '$');
    return { method: method.toUpperCase(), path, dynamic, matcher, covered: false };
  }),
).sort((a, b) => a.dynamic - b.dynamic);

for (const line of (await readFile(HRONOS_API_OPERATIONS_LOG, 'utf8')).split('\n').filter(Boolean)) {
  const { method, path } = JSON.parse(line);
  const operation = operations.find((entry) => entry.method === method && entry.matcher.test(path));
  if (operation) operation.covered = true;
}

const summary = operations.map(({ method, path, covered }) => ({ method, path, covered }))
  .sort((a, b) => a.path.localeCompare(b.path) || a.method.localeCompare(b.method));
const missing = summary.filter((operation) => !operation.covered);
const heading = `Проверены успешные ответы ${summary.length - missing.length} из ${summary.length} операций OpenAPI.`;

await mkdir('coverage', { recursive: true });
await writeFile(join('coverage', 'api-operations.json'), JSON.stringify(summary, null, 2) + '\n');
console.log(heading);
if (!summary.length || missing.length) {
  console.error(missing.map(({ method, path }) => `${method} ${path}`).join('\n'));
  process.exitCode = 1;
}
