const { appendFileSync } = require('node:fs');

const mailbox = process.env.HRONOS_TEST_MAILBOX;
if (!mailbox) throw new Error('Для тестовой почты нужен HRONOS_TEST_MAILBOX');

const fetchOriginal = globalThis.fetch;
globalThis.fetch = async (input, options) => {
  if (input !== 'https://api.resend.com/emails') return fetchOriginal(input, options);
  const { to, text } = JSON.parse(options.body);
  if (!Array.isArray(to) || to.some((address) => !address.endsWith('@example.test'))) {
    throw new Error('Почтовый тест принимает только адреса example.test');
  }
  appendFileSync(mailbox, JSON.stringify({ to, text }) + '\n', { mode: 0o600 });
  const rejected = to.some((address) => address.startsWith('mail-failure-'));
  return new Response(null, { status: rejected ? 503 : 202 });
};
