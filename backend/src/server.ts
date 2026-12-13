import { createApp } from './app';
import { env } from './config/env';
import { createDatabase } from './db/database';
import { ensureAdminUser } from './db/seed';

const db = createDatabase();
ensureAdminUser(db);

const app = createApp(db);

app.listen(env.port, () => {
  console.log(`Server running on http://localhost:${env.port} (db: ${db.name})`);
});
