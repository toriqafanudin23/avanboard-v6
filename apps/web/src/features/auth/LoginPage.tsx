import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router';
import { AUTH_LIMITS, auth } from '@avanboard/shared';
import { trackEvent } from '@/analytics';
import { detectLang, getMessages } from '@/i18n';
import { ApiError } from '@/lib/api';
import { Button } from '@/ui/Button';
import { TextInput } from '@/ui/TextInput';
import { authApi } from './authApi';
import { authErrorText } from './authErrors';
import { useAuth } from './authContext';
import { safeNext } from './safeNext';
import { useCountdown } from './useCountdown';

const RESEND_SECONDS = AUTH_LIMITS.resendCooldownSeconds;
const CODE_LENGTH = AUTH_LIMITS.codeLength;

/** /masuk: email -> kode 6 digit (rencana 8.4). Tautan di email membuka /masuk/tautan. */
export function LoginPage() {
  const lang = detectLang();
  const t = getMessages(lang);
  const { state, ensure, signedIn } = useAuth();
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));

  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [left, restart] = useCountdown(0);
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    ensure();
  }, [ensure]);
  useEffect(() => {
    if (step === 'code') codeRef.current?.focus();
  }, [step]);

  if (state.status === 'authed') return <Navigate to={next} replace />;

  async function sendEmail(e?: FormEvent) {
    e?.preventDefault();
    const parsed = auth.email.safeParse(email);
    if (!parsed.success) {
      setError(t.auth.errors.invalidEmail);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await authApi.start(parsed.data, lang);
      setCode('');
      setStep('code');
      restart(RESEND_SECONDS);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'RESEND_COOLDOWN') {
        // Sudah ada tantangan hidup di peramban ini: langsung ke kolom kode.
        setStep('code');
        restart(err.extra.retryAfter ?? RESEND_SECONDS);
      }
      setError(authErrorText(t, err));
    } finally {
      setBusy(false);
    }
  }

  async function submitCode(value: string) {
    setBusy(true);
    setError(null);
    try {
      const res = await authApi.verifyCode(value);
      trackEvent('login_success');
      signedIn(res.user); // pengalihan lewat <Navigate> di atas
    } catch (err) {
      setError(authErrorText(t, err));
      setCode('');
      codeRef.current?.focus();
    } finally {
      setBusy(false);
    }
  }

  function onCodeChange(raw: string) {
    const digits = raw.replace(/\D/g, '').slice(0, CODE_LENGTH);
    setCode(digits);
    if (digits.length === CODE_LENGTH && !busy) void submitCode(digits);
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-paper p-6 text-ink">
      <div className="w-full max-w-sm">
        <h1 className="text-2xl font-bold">{step === 'email' ? t.auth.title : t.auth.codeTitle}</h1>

        {step === 'email' ? (
          <form className="mt-6 space-y-4" onSubmit={(e) => void sendEmail(e)} noValidate>
            <div className="space-y-1">
              <label htmlFor="email" className="block text-sm font-medium">
                {t.auth.emailLabel}
              </label>
              <TextInput
                id="email"
                type="email"
                name="email"
                autoComplete="email"
                inputMode="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-describedby="email-hint"
              />
              <p id="email-hint" className="text-sm opacity-70">
                {t.auth.emailHint}
              </p>
            </div>
            {error && (
              <p role="alert" className="text-sm text-danger">
                {error}
              </p>
            )}
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? t.auth.sending : t.auth.sendButton}
            </Button>
            <p className="text-sm opacity-70">{t.auth.consent}</p>
          </form>
        ) : (
          <form
            className="mt-6 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (code.length === CODE_LENGTH && !busy) void submitCode(code);
            }}
          >
            <p>{t.auth.codeSent(email.trim().toLowerCase())}</p>
            <div className="space-y-1">
              <label htmlFor="code" className="block text-sm font-medium">
                {t.auth.codeLabel}
              </label>
              <TextInput
                id="code"
                ref={codeRef}
                name="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]*"
                maxLength={CODE_LENGTH}
                value={code}
                onChange={(e) => onCodeChange(e.target.value)}
                className="text-center font-mono text-2xl tracking-widest"
                disabled={busy}
              />
            </div>
            {error && (
              <p role="alert" className="text-sm text-danger">
                {error}
              </p>
            )}
            <Button type="submit" className="w-full" disabled={busy || code.length !== CODE_LENGTH}>
              {busy ? t.auth.verifying : t.auth.codeButton}
            </Button>
            <p className="text-sm opacity-70">{t.auth.orLink}</p>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Button
                tone="ghost"
                disabled={busy || left > 0}
                onClick={() => void sendEmail()}
              >
                {left > 0 ? t.auth.resendIn(left) : t.auth.resend}
              </Button>
              <Button tone="ghost" onClick={() => setStep('email')}>
                {t.auth.otherEmail}
              </Button>
            </div>
          </form>
        )}

        <p className="mt-8 text-sm">
          <Link to="/" className="underline">
            {t.app.name}
          </Link>
        </p>
      </div>
    </main>
  );
}
