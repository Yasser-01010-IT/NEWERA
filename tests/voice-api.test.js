import assert from 'node:assert/strict';
import { test } from 'node:test';
import { handleVoiceRequest } from '../api/voice.js';

function createResponse() {
  return {
    headers: {},
    setHeader(name, value) {
      this.headers[name.toLowerCase()] = value;
    },
    end(body) {
      this.body = body;
    },
  };
}

test('rejects non-POST requests without calling ElevenLabs', async () => {
  const response = createResponse();
  await handleVoiceRequest({ method: 'GET', headers: {} }, response, {
    fetchImpl: () => assert.fail('Provider must not be called'),
  });

  assert.equal(response.statusCode, 405);
  assert.deepEqual(JSON.parse(response.body), { error: 'method_not_allowed' });
  assert.equal(response.headers.allow, 'POST');
});

test('rejects cross-origin requests before calling ElevenLabs', async () => {
  const response = createResponse();
  await handleVoiceRequest({
    method: 'POST',
    body: { text: 'Bonjour.' },
    headers: { origin: 'https://other.example', host: 'museum.example' },
  }, response, {
    env: { ELEVENLABS_API_KEY: 'test-secret', ELEVENLABS_VOICE_ID: 'voice-123' },
    fetchImpl: () => assert.fail('Provider must not be called'),
  });

  assert.equal(response.statusCode, 403);
  assert.deepEqual(JSON.parse(response.body), { error: 'origin_not_allowed' });
});

test('does not expose an API key when the server is not configured', async () => {
  const response = createResponse();
  await handleVoiceRequest({
    method: 'POST',
    body: { text: 'Bonjour.' },
    headers: { 'x-forwarded-for': 'voice-test-unconfigured' },
  }, response, {
    env: { ELEVENLABS_API_KEY: '', ELEVENLABS_VOICE_ID: '' },
    fetchImpl: () => assert.fail('Provider must not be called'),
  });

  assert.equal(response.statusCode, 503);
  assert.deepEqual(JSON.parse(response.body), { error: 'voice_service_not_configured' });
  assert.equal(response.body.includes('secret'), false);
});

test('sends French voice settings to ElevenLabs and returns the audio bytes', async () => {
  const response = createResponse();
  const audio = new Uint8Array([1, 2, 3]);
  await handleVoiceRequest({
    method: 'POST',
    body: { text: 'Bonjour.' },
    headers: { 'x-forwarded-for': 'voice-test-configured' },
  }, response, {
    env: { ELEVENLABS_API_KEY: 'test-secret', ELEVENLABS_VOICE_ID: 'voice-123' },
    fetchImpl: async (url, options) => {
      assert.equal(url, 'https://api.elevenlabs.io/v1/text-to-speech/voice-123?output_format=mp3_44100_128');
      assert.equal(options.headers['xi-api-key'], 'test-secret');
      assert.equal(options.headers.Accept, 'audio/mpeg');
      assert.deepEqual(JSON.parse(options.body), {
        text: 'Bonjour.',
        model_id: 'eleven_multilingual_v2',
        voice_settings: { stability: 0.45, similarity_boost: 0.75 },
      });
      return new Response(audio, { status: 200, headers: { 'Content-Type': 'audio/mpeg' } });
    },
  });

  assert.equal(response.statusCode, 200);
  assert.equal(response.headers['content-type'], 'audio/mpeg');
  assert.deepEqual([...response.body], [...audio]);
});

test('uses the dedicated voice ID for the space voice profile', async () => {
  const response = createResponse();
  await handleVoiceRequest({
    method: 'POST',
    body: { text: 'Bienvenue dans la salle spatiale.', voiceProfile: 'space' },
    headers: { 'x-forwarded-for': 'voice-test-space-profile' },
  }, response, {
    env: { ELEVENLABS_API_KEY: 'test-secret', ELEVENLABS_VOICE_ID: 'default-voice' },
    fetchImpl: async url => {
      assert.equal(
        url,
        'https://api.elevenlabs.io/v1/text-to-speech/sANWqF1bCMzR6eyZbCGw?output_format=mp3_44100_128',
      );
      return new Response(new Uint8Array([1]), { status: 200, headers: { 'Content-Type': 'audio/mpeg' } });
    },
  });

  assert.equal(response.statusCode, 200);
});

test('uses the dedicated voice ID for the technology voice profile', async () => {
  const response = createResponse();
  await handleVoiceRequest({
    method: 'POST',
    body: { text: 'Bienvenue dans la salle Technologie.', voiceProfile: 'technology' },
    headers: { 'x-forwarded-for': 'voice-test-technology-profile' },
  }, response, {
    env: { ELEVENLABS_API_KEY: 'test-secret', ELEVENLABS_VOICE_ID: 'default-voice' },
    fetchImpl: async url => {
      assert.equal(
        url,
        'https://api.elevenlabs.io/v1/text-to-speech/0SpgpJ4D3MpHCiWdyTg3?output_format=mp3_44100_128',
      );
      return new Response(new Uint8Array([1]), { status: 200, headers: { 'Content-Type': 'audio/mpeg' } });
    },
  });

  assert.equal(response.statusCode, 200);
});

test('rejects unsupported voice profiles before calling ElevenLabs', async () => {
  const response = createResponse();
  await handleVoiceRequest({
    method: 'POST',
    body: { text: 'Bonjour.', voiceProfile: 'unknown' },
    headers: { 'x-forwarded-for': 'voice-test-invalid-profile' },
  }, response, {
    env: { ELEVENLABS_API_KEY: 'test-secret', ELEVENLABS_VOICE_ID: 'default-voice' },
    fetchImpl: () => assert.fail('Provider must not be called'),
  });

  assert.equal(response.statusCode, 400);
  assert.deepEqual(JSON.parse(response.body), { error: 'voice_profile_not_supported' });
});
