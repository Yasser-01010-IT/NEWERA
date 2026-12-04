const MAX_TEXT_LENGTH = 3000;
const MAX_BODY_BYTES = 16_384;
const RATE_WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 24;
const SPACE_VOICE_ID = 'sANWqF1bCMzR6eyZbCGw';
const TECHNOLOGY_VOICE_ID = '0SpgpJ4D3MpHCiWdyTg3';
const requestsByAddress = new Map();

function sendJson(res, status, value) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(value));
}

function requestError(message, statusCode) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function hasSameOrigin(req) {
  const origin = req.headers?.origin;
  if (!origin) return true;
  try {
    return new URL(origin).host === req.headers.host;
  } catch {
    return false;
  }
}

function readBody(req) {
  if (req.body !== undefined) {
    try {
      return Promise.resolve(typeof req.body === 'string' ? JSON.parse(req.body) : req.body);
    } catch {
      return Promise.reject(requestError('Invalid JSON body.', 400));
    }
  }

  return new Promise((resolve, reject) => {
    let raw = '';
    let size = 0;
    let tooLarge = false;
    req.on('data', chunk => {
      if (tooLarge) return;
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        tooLarge = true;
        reject(requestError('Request body is too large.', 413));
        return;
      }
      raw += chunk;
    });
    req.on('end', () => {
      if (tooLarge) return;
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(requestError('Invalid JSON body.', 400));
      }
    });
    req.on('error', reject);
  });
}

function isRateLimited(req) {
  const forwardedFor = req.headers?.['x-forwarded-for'];
  const address = (Array.isArray(forwardedFor) ? forwardedFor[0] : forwardedFor)
    ?.split(',')[0]
    ?.trim() || req.socket?.remoteAddress || 'unknown';
  const now = Date.now();
  const recent = (requestsByAddress.get(address) ?? [])
    .filter(timestamp => now - timestamp < RATE_WINDOW_MS);
  if (recent.length >= MAX_REQUESTS_PER_WINDOW) {
    requestsByAddress.set(address, recent);
    return true;
  }
  recent.push(now);
  requestsByAddress.set(address, recent);
  if (requestsByAddress.size > 1000) {
    for (const [key, timestamps] of requestsByAddress) {
      if (!timestamps.some(timestamp => now - timestamp < RATE_WINDOW_MS)) {
        requestsByAddress.delete(key);
      }
    }
  }
  return false;
}

export async function handleVoiceRequest(req, res, { env = process.env, fetchImpl = fetch } = {}) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, { error: 'method_not_allowed' });
    return;
  }
  if (!hasSameOrigin(req)) {
    sendJson(res, 403, { error: 'origin_not_allowed' });
    return;
  }

  let body;
  try {
    body = await readBody(req);
  } catch (error) {
    sendJson(res, error.statusCode ?? 400, { error: 'invalid_request' });
    return;
  }

  const text = typeof body?.text === 'string' ? body.text.trim() : '';
  if (!text) {
    sendJson(res, 400, { error: 'text_required' });
    return;
  }
  if (text.length > MAX_TEXT_LENGTH) {
    sendJson(res, 413, { error: 'text_too_long' });
    return;
  }

  const voiceProfile = body?.voiceProfile;
  if (voiceProfile !== undefined && !['space', 'technology'].includes(voiceProfile)) {
    sendJson(res, 400, { error: 'voice_profile_not_supported' });
    return;
  }

  const apiKey = env.ELEVENLABS_API_KEY;
  const voiceId = voiceProfile === 'space'
    ? SPACE_VOICE_ID
    : voiceProfile === 'technology'
      ? TECHNOLOGY_VOICE_ID
      : env.ELEVENLABS_VOICE_ID;
  if (!apiKey || !voiceId) {
    sendJson(res, 503, { error: 'voice_service_not_configured' });
    return;
  }
  if (isRateLimited(req)) {
    sendJson(res, 429, { error: 'voice_rate_limit_exceeded' });
    return;
  }

  let response;
  try {
    response = await fetchImpl(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`,
      {
        method: 'POST',
        headers: {
          'xi-api-key': apiKey,
          'Content-Type': 'application/json',
          Accept: 'audio/mpeg',
        },
        body: JSON.stringify({
          text,
          model_id: 'eleven_multilingual_v2',
          voice_settings: { stability: 0.45, similarity_boost: 0.75 },
        }),
      },
    );
  } catch (error) {
    console.error('ElevenLabs request failed:', error);
    sendJson(res, 502, { error: 'voice_provider_unavailable' });
    return;
  }

  if (!response.ok) {
    console.error(`ElevenLabs returned HTTP ${response.status}.`);
    sendJson(res, response.status === 429 ? 429 : 502, { error: 'voice_provider_unavailable' });
    return;
  }
  if (!response.headers.get('content-type')?.startsWith('audio/')) {
    console.error('ElevenLabs returned a non-audio response.');
    sendJson(res, 502, { error: 'invalid_voice_response' });
    return;
  }

  let audio;
  try {
    audio = Buffer.from(await response.arrayBuffer());
  } catch (error) {
    console.error('Unable to read the ElevenLabs audio response:', error);
    sendJson(res, 502, { error: 'invalid_voice_response' });
    return;
  }
  res.statusCode = 200;
  res.setHeader('Content-Type', 'audio/mpeg');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Length', String(audio.length));
  res.end(audio);
}

export default function voiceHandler(req, res) {
  return handleVoiceRequest(req, res);
}
