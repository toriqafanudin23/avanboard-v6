import { useNavigate } from 'react-router';
import { getMessages } from '@/i18n';
import { Button } from '@/ui/Button';

export function NotFoundPage() {
  const t = getMessages('id');
  const navigate = useNavigate();
  return (
    <main className="grid min-h-dvh place-items-center bg-paper p-6 text-ink">
      <div className="max-w-md text-center">
        <h1 className="text-3xl font-bold">404</h1>
        <p className="mt-3">{t.notFound.message}</p>
        <Button className="mt-6" onClick={() => void navigate('/')}>
          {t.notFound.home}
        </Button>
      </div>
    </main>
  );
}
