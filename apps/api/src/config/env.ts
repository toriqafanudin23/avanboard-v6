import { z } from 'zod';

const num = (def: number) => z.coerce.number().int().positive().default(def);

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),

  APP_URL: z.url().optional(),
  VERCEL_URL: z.string().optional(), // diatur Vercel (tanpa skema)

  DATABASE_URL: z.string().regex(/^postgres(ql)?:\/\//, 'harus URL postgres://'),
  DATABASE_CA: z.string().optional(), // PEM CA Supabase; bila ada, sertifikat diverifikasi
  DATABASE_POOL_MAX: num(5),

  SUPABASE_URL: z.url().optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),

  SMTP_HOST: z.string().default('smtp.gmail.com'),
  SMTP_PORT: num(465),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  SMTP_FROM: z.string().optional(),

  AUTH_PEPPER: z.string().min(32, 'minimal 32 karakter'),
  CRON_SECRET: z.string().min(16, 'minimal 16 karakter'),

  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(1),
});

export type Env = z.infer<typeof schema> & {
  /** Alamat dasar aplikasi tanpa garis miring akhir. Dari APP_URL, atau VERCEL_URL. */
  appUrl: string;
};

/** Parse env. Nilai kosong ("KEY=") dianggap tidak diisi. Gagal cepat bila tidak sah. */
export function parseEnv(source: Record<string, string | undefined>): Env {
  const cleaned = Object.fromEntries(Object.entries(source).filter(([, v]) => v !== '' && v !== undefined));
  const result = schema.safeParse(cleaned);
  if (!result.success) {
    const lines = result.error.issues.map((i) => ` - ${i.path.join('.') || '(akar)'}: ${i.message}`);
    throw new Error(`Konfigurasi env tidak sah:\n${lines.join('\n')}`);
  }
  const data = result.data;
  const base = data.APP_URL ?? (data.VERCEL_URL ? `https://${data.VERCEL_URL}` : undefined);
  if (!base) throw new Error('Konfigurasi env tidak sah:\n - APP_URL: wajib (atau VERCEL_URL dari Vercel)');
  return { ...data, appUrl: base.replace(/\/+$/, '') };
}

let cached: Env | undefined;

/** Env proses, di-cache per instance. Hanya dibaca saat startup. */
export function loadEnv(): Env {
  cached ??= parseEnv(process.env);
  return cached;
}
