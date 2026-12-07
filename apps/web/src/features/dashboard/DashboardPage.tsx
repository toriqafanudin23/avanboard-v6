import { useNavigate } from 'react-router';
import { useAuth } from '@/features/auth/authContext';
import { detectLang, getMessages } from '@/i18n';
import { Button } from '@/ui/Button';

/** Kerangka sementara; daftar papan menyusul di Fase 3. Gunanya: tujuan setelah masuk + uji penjaga rute. */
export function DashboardPage() {
  const t = getMessages(detectLang());
  const { state, signOut } = useAuth();
  const navigate = useNavigate();
  if (state.status !== 'authed') return null;

  return (
    <main className="grid min-h-dvh place-items-center bg-paper p-6 text-ink">
      <div className="max-w-md space-y-3 text-center">
        <h1 className="text-3xl font-bold">{t.dashboard.hello(state.user.name)}</h1>
        <p>{state.user.email}</p>
        <p className="opacity-70">{t.dashboard.soon}</p>
        <Button
          tone="ghost"
          onClick={() => {
            void signOut().then(() => navigate('/', { replace: true }));
          }}
        >
          {t.auth.signOut}
        </Button>
      </div>
    </main>
  );
}
