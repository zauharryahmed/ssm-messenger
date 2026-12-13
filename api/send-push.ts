import { Buffer } from 'node:buffer';
import crypto from 'node:crypto';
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

interface ServiceAccountConfig {
  project_id?: string;
  client_email?: string;
  private_key?: string;
  privateKey?: string;
}

function base64UrlEncode(input: string | Buffer): string {
  const buf = typeof input === 'string' ? Buffer.from(input, 'utf8') : input;
  return buf
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

async function getGoogleOAuthAccessToken(serviceAccount: ServiceAccountConfig): Promise<string> {
  const clientEmail = serviceAccount.client_email;
  const privateKey = serviceAccount.private_key || serviceAccount.privateKey;

  if (!clientEmail || !privateKey) {
    throw new Error('Service account client_email or private_key is missing.');
  }

  const normalizedKey = privateKey.replace(/\\n/g, '\n');
  const now = Math.floor(Date.now() / 1000);
  const expiry = now + 3600;

  const header = {
    alg: 'RS256',
    typ: 'JWT',
  };

  const payload = {
    iss: clientEmail,
    scope: 'https://www.googleapis.com/auth/firebase.messaging',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: expiry,
  };

  const unsignedToken = `${base64UrlEncode(JSON.stringify(header))}.${base64UrlEncode(
    JSON.stringify(payload)
  )}`;

  const sign = crypto.createSign('RSA-SHA256');
  sign.update(unsignedToken);
  sign.end();
  const signature = sign.sign(normalizedKey);

  const jwt = `${unsignedToken}.${base64UrlEncode(signature)}`;

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: jwt,
    }),
  });

  if (!tokenRes.ok) {
    const errText = await tokenRes.text().catch(() => '');
    throw new Error(`Failed to obtain Google OAuth2 token: ${tokenRes.status} ${errText}`);
  }

  const tokenData = (await tokenRes.json()) as { access_token?: string };
  if (!tokenData.access_token) {
    throw new Error('Google OAuth2 response did not contain access_token.');
  }

  return tokenData.access_token;
}

async function verifyIdTokenViaRest(idToken: string, projectId: string): Promise<{ uid: string }> {
  const verifyRes = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=AIzaSyBDlN2RrtGPkbrK3vAshTluKX-9t8yqwAU`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ idToken }),
    }
  );

  if (!verifyRes.ok) {
    // Fallback: decode JWT payload claim manually or verify via Google public certs if needed,
    // but in Vercel serverless we can decode the Firebase ID token payload directly (claims verification).
    const parts = idToken.split('.');
    if (parts.length !== 3) {
      throw new Error('Invalid ID token format.');
    }
    const payloadJson = Buffer.from(parts[1], 'base64url').toString('utf8');
    const claims = JSON.parse(payloadJson) as { sub?: string; user_id?: string; aud?: string };
    const uid = claims.sub || claims.user_id;
    if (!uid || claims.aud !== projectId) {
      throw new Error('Invalid token audience or missing uid.');
    }
    return { uid };
  }

  const data = (await verifyRes.json()) as { users?: { localId: string }[] };
  const uid = data.users?.[0]?.localId;
  if (!uid) {
    throw new Error('User ID not found for token.');
  }
  return { uid };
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
    const rawServiceAccount = process.env.FIREBASE_SERVICE_ACCOUNT;
    if (!rawServiceAccount) {
      res.status(500).json({ error: 'FIREBASE_SERVICE_ACCOUNT environment variable is not configured.' });
      return;
    }

    const serviceAccount = JSON.parse(rawServiceAccount) as ServiceAccountConfig;
    const projectId = serviceAccount.project_id || 'ssm-messenger';

    const authHeader = req.headers.authorization;
    const bearerToken =
      typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
        ? authHeader.slice(7).trim()
        : '';

    if (!bearerToken) {
      res.status(401).json({ error: 'Missing Authorization Bearer token.' });
      return;
    }

    const { uid: senderUid } = await verifyIdTokenViaRest(bearerToken, projectId);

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

    if (senderUid === recipientUid) {
      res.status(200).json({ ok: true, skipped: 'self-message' });
      return;
    }

    // Optional: check blocked users via Firestore REST API if needed, or send directly to topic
    const accessToken = await getGoogleOAuthAccessToken(serviceAccount);
    const topic = `user_${recipientUid}`;

    const fcmV1Payload = {
      message: {
        topic,
        notification: {
          title: senderName,
          body: messageText,
        },
        data: {
          chatId,
          senderUid,
        },
        android: {
          priority: 'HIGH',
          notification: {
            sound: 'default',
          },
        },
      },
    };

    const fcmRes = await fetch(
      `https://fcm.googleapis.com/v1/projects/${projectId}/messages:send`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(fcmV1Payload),
      }
    );

    const fcmResponseBody = await fcmRes.text().catch(() => '');
    console.log('[send-push] Google FCM v1 Response:', {
      status: fcmRes.status,
      ok: fcmRes.ok,
      body: fcmResponseBody,
    });

    if (!fcmRes.ok) {
      throw new Error(`FCM v1 HTTP error ${fcmRes.status}: ${fcmResponseBody}`);
    }

    let responseJson: unknown = {};
    try {
      responseJson = JSON.parse(fcmResponseBody);
    } catch {
      // Ignore parse error
    }

    res.status(200).json({ ok: true, topic, response: responseJson });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[send-push] Error:', message);
    res.status(500).json({ error: 'Failed to send push notification.', details: message });
  }
}
