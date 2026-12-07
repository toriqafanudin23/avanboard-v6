import { describe, expect, it } from 'vitest';
import { createLogger } from '../../lib/logger';
import { AppError } from '../../middleware/errors';
import { testEnv } from '../../test/helpers';
import { createMailer, type MailTransport } from './mailer';

const logger = createLogger(testEnv());
const msg = { to: 'a@b.id', subject: 'Uji', text: 'isi' };

describe('createMailer', () => {
  it('mengirim lewat transport dengan alamat pengirim', async () => {
    const calls: unknown[] = [];
    const tx: MailTransport = { sendMail: (o) => (calls.push(o), Promise.resolve({})) };
    await createMailer(testEnv({ SMTP_FROM: 'masuk@avan.id' }), logger, tx).send(msg);
    expect(calls).toEqual([{ from: 'masuk@avan.id', ...msg }]);
  });

  it('mencoba ulang satu kali lalu berhasil', async () => {
    let n = 0;
    const tx: MailTransport = {
      sendMail: () => (++n === 1 ? Promise.reject(new Error('putus')) : Promise.resolve({})),
    };
    await createMailer(testEnv(), logger, tx).send(msg);
    expect(n).toBe(2);
  });

  it('gagal dua kali -> MAIL_FAILED 502 tanpa membocorkan galat', async () => {
    let n = 0;
    const tx: MailTransport = { sendMail: () => (n++, Promise.reject(new Error('rahasia smtp'))) };
    const err = await createMailer(testEnv(), logger, tx).send(msg).catch((e: unknown) => e);
    expect(n).toBe(2);
    expect(err).toBeInstanceOf(AppError);
    expect((err as AppError).status).toBe(502);
    expect((err as AppError).message).not.toContain('rahasia');
  });

  it('tanpa SMTP di produksi -> 503; di development hanya dicetak ke log', async () => {
    const prod = createMailer(testEnv({ NODE_ENV: 'production' }), logger);
    await expect(prod.send(msg)).rejects.toMatchObject({ status: 503, code: 'MAIL_NOT_CONFIGURED' });
    const dev = createMailer(testEnv({ NODE_ENV: 'development' }), logger);
    await expect(dev.send(msg)).resolves.toBeUndefined();
  });
});
