// Pengembangan lokal saja: `npm run dev -w @avanboard/api`.
import app from './index';

const port = Number(process.env.PORT ?? 3001);
app.listen(port, () => {
  console.log(`api siap di http://localhost:${port}/api/healthz`);
});
