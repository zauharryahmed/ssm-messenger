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

interface SendPushBody {
  recipientUid?: unknown;
  senderName?: unknown;
  messageText?: unknown;
  chatId?: unknown;
}

async function readJsonBody(req: VercelRequest): Promise<SendPushBody> {
  if (req.body && typeof req.body === 'object') {
    return req.body as SendPushBody;
  }
  if (typeof req.body === 'string') {
    return JSON.parse(req.body) as SendPushBody;
  }

  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : (chunk as Buffer));
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  return JSON.parse(raw) as SendPushBody;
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
      res.status(500).json({ error: 'OneSignal environment variables (ONESIGNAL_APP_ID, ONESIGNAL_REST_API_KEY) are not configured.' });
      return;
    }

    const body = await readJsonBody(req);
    const recipientUid =
      typeof body.recipientUid === 'string' ? body.recipientUid.trim() : '';
    const senderName =
      typeof body.senderName === 'string' ? body.senderName.trim().slice(0, 60) : '';
    const messageText =
      typeof body.messageText === 'string' ? body.messageText.trim().slice(0, 300) : '';
    const chatId = typeof body.chatId === 'string' ? body.chatId.trim() : '';

    if (!recipientUid || !senderName || !messageText || !chatId) {
      res.status(400).json({ error: 'Missing required push payload fields.' });
      return;
    }

    const oneSignalPayload = {
      app_id: oneSignalAppId,
      target_channel: 'push',
      include_aliases: {
        external_id: [recipientUid],
      },
      headings: {
        en: senderName,
      },
      contents: {
        en: messageText,
      },
      android_sound: 'default',
      priority: 10,
    };

    let oneSignalRes = await fetch('https://api.onesignal.com/notifications', {
      method: 'POST',
      headers: {
        Authorization: `Key ${oneSignalRestApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(oneSignalPayload),
    });

    let responseBody = await oneSignalRes.text().catch(() => '');
    console.log('[send-push] OneSignal Response (Primary):', {
      status: oneSignalRes.status,
      body: responseBody,
    });

    let parsedJson: any = {};
    try {
      parsedJson = JSON.parse(responseBody);
    } catch {
      // Ignore parse error
    }

    const hasValidId = typeof parsedJson?.id === 'string' && parsedJson.id.trim().length > 0;
    const recipientsCount =
      typeof parsedJson?.recipients === 'number'
        ? parsedJson.recipients
        : hasValidId
        ? 1
        : 0;

    if (!oneSignalRes.ok || !hasValidId || recipientsCount === 0) {
      console.log('[send-push] Primary request returned 0 recipients or failed. Trying fallback with tag filters...');
      const fallbackPayload = {
        app_id: oneSignalAppId,
        target_channel: 'push',
        filters: [
          { field: 'tag', key: 'user_id', relation: '=', value: recipientUid },
        ],
        headings: {
          en: senderName,
        },
        contents: {
          en: messageText,
        },
        android_sound: 'default',
        priority: 10,
      };

      const fallbackRes = await fetch('https://api.onesignal.com/notifications', {
        method: 'POST',
        headers: {
          Authorization: `Key ${oneSignalRestApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(fallbackPayload),
      });

      const fallbackBody = await fallbackRes.text().catch(() => '');
      console.log('[send-push] OneSignal Response (Fallback Tag Filter):', {
        status: fallbackRes.status,
        body: fallbackBody,
      });

      if (!fallbackRes.ok) {
        throw new Error(`OneSignal fallback API error ${fallbackRes.status}: ${fallbackBody}`);
      }

      try {
        parsedJson = JSON.parse(fallbackBody);
      } catch {
        // Ignore parse error
      }
      oneSignalRes = fallbackRes;
    }

    res.status(200).json({ ok: true, recipientUid, response: parsedJson });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[send-push] OneSignal Error:', message);
    res.status(500).json({ error: 'Failed to send OneSignal push notification.', details: message });
  }
}
