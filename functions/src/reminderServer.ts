// Optional standalone process for deployments without Cloud Scheduler.
import { initializeApp } from 'firebase-admin/app';
import express from 'express';
import { dispatchDue, goalPushSettings } from './push';

initializeApp();
const app = express();
app.use(
  express.json({
    limit: '8kb',
    verify(req, _res, buffer) {
      Object.assign(req, { rawBody: buffer });
    },
  }),
);
// firebase-functions bundles Express 4 typings. The callable verifies the ID token.
const callable = goalPushSettings as unknown as express.RequestHandler;
app.post('/goalPushSettings', callable);
app.options('/goalPushSettings', callable);
app.get('/health', (_req, res) => {
  res.sendStatus(200);
});
app.listen(Number(process.env.PORT || 8788));

async function tick() {
  try {
    await dispatchDue(Date.now());
  } catch {
    console.error('Reminder scheduler unavailable');
  } finally {
    setTimeout(tick, 15 * 60000 - (Date.now() % (15 * 60000)) + 1000);
  }
}
void tick();
