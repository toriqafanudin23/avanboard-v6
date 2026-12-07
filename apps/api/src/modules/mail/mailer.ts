import nodemailer from 'nodemailer';
import type { Env } from '../../config/env';
import type { Logger } from '../../lib/logger';
import { AppError } from '../../middleware/errors';

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export interface Mailer {
  send(message: MailMessage): Promise<void>;
}

/** Bagian Transporter yang dipakai; memudahkan tes. */
export interface MailTransport {
  sendMail(options: {
    from: string;
    to: string;
    subject: string;
    text: string;
    html?: string;
  }): Promise<unknown>;
}

type MailEnv = Pick<Env, 'NODE_ENV' | 'SMTP_HOST' | 'SMTP_PORT' | 'SMTP_USER' | 'SMTP_PASS' | 'SMTP_FROM'>;

/**
 * Pengirim email (Nodemailer). Dikirim langsung dan ditunggu, batas waktu pendek,
 * satu percobaan ulang. Tanpa SMTP: di development isi dicetak ke log; selain itu 503.
 */
export function createMailer(env: MailEnv, logger: Logger, transport?: MailTransport): Mailer {
  const smtpReady = Boolean(env.SMTP_USER && env.SMTP_PASS);
  const tx: MailTransport | null =
    transport ??
    (smtpReady
      ? nodemailer.createTransport({
          host: env.SMTP_HOST,
          port: env.SMTP_PORT,
          secure: env.SMTP_PORT === 465,
          auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
          connectionTimeout: 8_000,
          greetingTimeout: 8_000,
          socketTimeout: 8_000,
        })
      : null);
  const from = env.SMTP_FROM ?? env.SMTP_USER ?? 'masuk@localhost';

  return {
    async send(message) {
      if (!tx) {
        if (env.NODE_ENV === 'development') {
          // Hanya di development: tautan dan kode terlihat di terminal.
          logger.info({ subject: message.subject, text: message.text }, 'email (dev, tidak dikirim)');
          return;
        }
        throw new AppError(503, 'MAIL_NOT_CONFIGURED', 'Pengiriman email belum disiapkan.');
      }
      let lastError: unknown;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          await tx.sendMail({ from, ...message });
          return;
        } catch (err) {
          lastError = err;
        }
      }
      const code = (lastError as { code?: string } | undefined)?.code;
      logger.warn({ mailErrorCode: code }, 'pengiriman email gagal');
      throw new AppError(502, 'MAIL_FAILED', 'Email belum terkirim, coba lagi.');
    },
  };
}
