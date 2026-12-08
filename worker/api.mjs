const languages = new Set(['en', 'fr', 'hi', 'pa']);
const interests = new Set(['football', 'music', 'food', 'games']);
const headers = {'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'};
const respond = (data, status = 200) => Response.json(data, {status, headers});

async function getState(db, user) {
  const row = await db.prepare('SELECT language, interests, stage, joined FROM student_activity WHERE user_id = ?').bind(user).first();
  return {
    buddy: row?.language ? {language: row.language, interests: JSON.parse(row.interests), stage: row.stage} : null,
    joined: row?.joined === 1
  };
}

export async function handleApi(request, env) {
  const user = request.headers.get('oai-authenticated-user-id');
  if (!user) return respond({error: 'sign_in_required'}, 401);
  const url = new URL(request.url);
  if (request.method === 'GET') {
    if (url.pathname !== '/api/state') return respond({error: 'not_found'}, 404);
    return respond(await getState(env.DB, user));
  }
  if (request.method !== 'POST') return respond({error: 'method_not_allowed'}, 405);
  if (request.headers.get('Origin') !== url.origin) return respond({error: 'origin_forbidden'}, 403);
  if (!request.headers.get('Content-Type')?.startsWith('application/json')) return respond({error: 'invalid_content_type'}, 415);
  const raw = await request.text();
  if (raw.length > 1024) return respond({error: 'too_large'}, 413);
  let data;
  try { data = JSON.parse(raw); } catch { return respond({error: 'invalid_json'}, 400); }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return respond({error: 'invalid_request'}, 400);

  let update;
  switch (url.pathname) {
    case '/api/buddy': {
      if (!languages.has(data.language) || !Array.isArray(data.interests)
        || data.interests.length > interests.size || !data.interests.every(interest => interests.has(interest))) {
        return respond({error: 'invalid_preferences'}, 400);
      }
      update = env.DB.prepare(
        'INSERT INTO student_activity (user_id, language, interests) VALUES (?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET language = excluded.language, interests = excluded.interests'
      ).bind(user, data.language, JSON.stringify([...new Set(data.interests)]));
      break;
    }
    case '/api/buddy/cancel':
      update = env.DB.prepare(
        "UPDATE student_activity SET language = NULL, interests = '[]', stage = 0 WHERE user_id = ?"
      ).bind(user);
      break;
    case '/api/buddy/preview':
      if (![0, 1].includes(data.stage)) return respond({error: 'invalid_stage'}, 400);
      update = env.DB.prepare(
        'UPDATE student_activity SET stage = stage + 1 WHERE user_id = ? AND language IS NOT NULL AND stage = ?'
      ).bind(user, data.stage);
      break;
    case '/api/rsvp':
      if (typeof data.joined !== 'boolean') return respond({error: 'invalid_rsvp'}, 400);
      update = env.DB.prepare(
        'INSERT INTO student_activity (user_id, joined) VALUES (?, ?) ON CONFLICT(user_id) DO UPDATE SET joined = excluded.joined'
      ).bind(user, Number(data.joined));
      break;
    default: return respond({error: 'not_found'}, 404);
  }
  await update.run();
  return respond(await getState(env.DB, user));
}