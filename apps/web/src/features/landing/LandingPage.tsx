import { Link } from 'react-router';
import { buttonStyles } from '@/ui/Button';
import { getMessages } from '@/i18n';

export function LandingPage() {
  const t = getMessages('id');
  return (
    <main className="grid min-h-dvh place-items-center bg-paper p-6 text-ink">
      <div className="max-w-md text-center">
        <h1 className="text-4xl font-bold tracking-tight">{t.app.name}</h1>
        <p className="mt-3 text-lg">{t.landing.tagline}</p>
        <p className="mt-6 inline-block rounded-btn bg-brand px-4 py-2 text-sm font-medium text-ink">
          {t.landing.soon}
        </p>
        <div className="mt-6">
          <Link to="/masuk" className={buttonStyles()}>
            {t.auth.signIn}
          </Link>
        </div>
      </div>
    </main>
  );
}
