// Level Up Zepp OS App-Side Companion Service
// Fetches commitment reminders from Level Up backend using user's scoped Amazfit pair token (lu_zepp_...)
// and posts completion acknowledgements back to /v1/wearables/amazfit/ack.

const DEFAULT_API_BASE = 'https://levelup.sociopreneur.online';

function getConfig() {
  const apiBase = (settings.settingsStorage.getItem('levelup_api_base') || DEFAULT_API_BASE).replace(/\/+$/, '');
  const pairToken = (settings.settingsStorage.getItem('levelup_pair_token') || '').trim();
  return { apiBase, pairToken };
}

async function fetchReminderFeed() {
  const { apiBase, pairToken } = getConfig();
  if (!pairToken) {
    return { ok: false, error: 'Missing Amazfit pairing token in Zepp App settings.' };
  }
  const response = await fetch({
    url: `${apiBase}/v1/wearables/reminders/feed`,
    method: 'GET',
    headers: {
      Authorization: `Bearer ${pairToken}`,
      'Content-Type': 'application/json',
    },
  });
  const body = typeof response.body === 'string' ? JSON.parse(response.body) : response.body;
  return { ok: response.status >= 200 && response.status < 300, data: body };
}

async function ackReminder(commitmentId, dateKey) {
  const { apiBase, pairToken } = getConfig();
  if (!pairToken) {
    return { ok: false, error: 'Missing pairing token.' };
  }
  const response = await fetch({
    url: `${apiBase}/v1/wearables/amazfit/ack`,
    method: 'POST',
    headers: {
      Authorization: `Bearer ${pairToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ commitmentId, dateKey }),
  });
  const body = typeof response.body === 'string' ? JSON.parse(response.body) : response.body;
  return { ok: response.status >= 200 && response.status < 300, data: body };
}

AppSideService({
  onInit() {},
  onRequest(req, res) {
    if (req.method === 'GET_REMINDERS') {
      fetchReminderFeed()
        .then((result) => res(null, result))
        .catch((err) => res(null, { ok: false, error: String(err) }));
      return;
    }
    if (req.method === 'ACK_REMINDER') {
      ackReminder(req.params?.commitmentId, req.params?.dateKey)
        .then((result) => res(null, result))
        .catch((err) => res(null, { ok: false, error: String(err) }));
      return;
    }
    res(null, { ok: false, error: `Unknown method: ${req.method}` });
  },
  onDestroy() {},
});
