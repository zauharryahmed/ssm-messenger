import { Buffer } from 'node:buffer';
import type { IncomingMessage, ServerResponse } from 'node:http';
import process from 'node:process';

interface VercelRequest extends IncomingMessage {
  body?: unknown;
}

interface VercelResponse extends ServerResponse {
  status: (code: number) => VercelResponse;
  json: (data: unknown) => void;
}

interface RegisterPushBody {
  uid?: unknown;
  oneSignalId?: unknown;
  playerId?: unknown;
  subscriptionId?: unknown;
}

async function readJsonBody(req: VercelRequest): Promise<RegisterPushBody> {
  if (req.body && typeof req.body === 'object') {
    return req.body as RegisterPushBody;
  }
  if (typeof req.body === 'string') {
    return JSON.parse(req.body) as RegisterPushBody;
  }

  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : (chunk as Buffer));
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  return JSON.parse(raw) as RegisterPushBody;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method Not Allowed' });
    return;
  }

  try {
    const oneSignalAppId = process.env.ONESIGNAL_APP_ID?.trim() || '';
    const oneSignalRestApiKey = process.env.ONESIGNAL_REST_API_KEY?.trim() || '';

    if (!oneSignalAppId || !oneSignalRestApiKey) {
      res.status(500).json({ error: 'OneSignal environment variables not configured.' });
      return;
    }

    const body = await readJsonBody(req);
    const uid = typeof body.uid === 'string' ? body.uid.trim() : '';
    let targetId =
      typeof body.oneSignalId === 'string'
        ? body.oneSignalId.trim()
        : typeof body.subscriptionId === 'string'
        ? body.subscriptionId.trim()
        : typeof body.playerId === 'string'
        ? body.playerId.trim()
        : '';

    if (!uid) {
      res.status(400).json({ error: 'Missing required uid field.' });
      return;
    }

    // If targetId (onesignal_id / subscription_id) is not provided in request, fetch recent subscriptions from OneSignal API
    if (!targetId) {
      try {
        const getSubsRes = await fetch(
          `https://api.onesignal.com/apps/${oneSignalAppId}/subscriptions`,
          {
            method: 'GET',
            headers: {
              Authorization: `Key ${oneSignalRestApiKey}`,
              'Accept': 'application/json',
            },
          }
        );

        if (getSubsRes.ok) {
          const subsData = (await getSubsRes.json().catch(() => null)) as any;
          const subscriptions = Array.isArray(subsData?.subscriptions)
            ? subsData.subscriptions
            : Array.isArray(subsData?.players)
            ? subsData.players
            : [];

          // Find latest active Android subscription/player without external_id or user_id tag
          const latestAndroid = subscriptions.find(
            (sub: any) =>
              (sub.device_type === 1 || sub.device_type === 11 || sub.platform === 'android' || sub.app_user_id === null || !sub.external_id)
          ) || subscriptions[0];

          if (latestAndroid) {
            targetId = latestAndroid.id || latestAndroid.subscription_id || latestAndroid.player_id;
          }
        }
      } catch (err) {
        console.warn('[register-push] Failed to fetch OneSignal subscriptions list:', err);
      }
    }

    if (!targetId) {
      res.status(400).json({ error: 'No device subscription ID or OneSignal ID found to bind.' });
      return;
    }

    // Call OneSignal User API to link external_id and tag user_id
    const patchPayload = {
      identity: {
        external_id: uid,
      },
      properties: {
        tags: {
          user_id: uid,
        },
      },
    };

    const patchRes = await fetch(
      `https://api.onesignal.com/apps/${oneSignalAppId}/users/by/onesignal_id/${targetId}`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Key ${oneSignalRestApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(patchPayload),
      }
    );

    const patchBody = await patchRes.text().catch(() => '');
    console.log('[register-push] OneSignal Link Response:', {
      status: patchRes.status,
      targetId,
      uid,
      body: patchBody,
    });

    let parsedPatch: any = {};
    try {
      parsedPatch = JSON.parse(patchBody);
    } catch {
      // Ignore parse error
    }

    res.status(200).json({ ok: true, uid, targetId, response: parsedPatch });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[register-push] Error:', message);
    res.status(500).json({ error: 'Failed to register push device.', details: message });
  }
}
