import { readFile } from 'node:fs/promises';

type Message = { to: string[]; text: string };

export const mailbox = process.env.HRONOS_TEST_MAILBOX;

export async function readMail(recipient: string): Promise<Message[]> {
  if (!mailbox) throw new Error('Для сценария восстановления нужен HRONOS_TEST_MAILBOX');
  try {
    const lines = (await readFile(mailbox, 'utf8')).trim().split('\n').filter(Boolean);
    return lines.map((line) => JSON.parse(line) as Message).filter(({ to }) => to.includes(recipient));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw error;
  }
}
