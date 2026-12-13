import { Buffer } from 'node:buffer';
import type { IncomingMessage, ServerResponse } from 'node:http';
import process from 'node:process';
import {
  cert,
  getApp,
  getApps,
  initializeApp,
  type App,
  type ServiceAccount,
} from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';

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

function getFirebaseAdminApp(): App {
  if (getApps().length > 0) {
    return getApp();
  }

  const rawServiceAccount = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!rawServiceAccount) {
    throw new Error('FIREBASE_SERVICE_ACCOUNT environment variable is not configured.');
  }

  const parsed = JSON.parse(rawServiceAccount) as ServiceAccount & {
    private_key?: string;
    privateKey?: string;
  };
  if (typeof parsed.private_key === 'string') {
    parsed.private_key = parsed.private_key.replace(/\\n/g, '\n');
  }
  if (typeof parsed.privateKey === 'string') {
    parsed.privateKey = parsed.privateKey.replace(/\\n/g, '\n');
  }

  return initializeApp({
    credential: cert(parsed),
  });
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
    const app = getFirebaseAdminApp();
    const authHeader = req.headers.authorization;
    const bearerToken =
      typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
        ? authHeader.slice(7).trim()
        : '';

    if (!bearerToken) {
      res.status(401).json({ error: 'Missing Authorization Bearer token.' });
      return;
    }

    const decodedToken = await getAuth(app).verifyIdToken(bearerToken);
    const senderUid = decodedToken.uid;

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

    const db = getFirestore(app);

    // Verify sender and recipient are participants of this chat
    const chatSnap = await db.collection('chats').doc(chatId).get();
    if (!chatSnap.exists) {
      res.status(404).json({ error: 'Chat not found.' });
      return;
    }
    const chatData = chatSnap.data() as { participants?: unknown } | undefined;
    const participants = Array.isArray(chatData?.participants)
      ? (chatData.participants as string[])
      : [];
    if (!participants.includes(senderUid) || !participants.includes(recipientUid)) {
      res.status(403).json({ error: 'Forbidden chat participant.' });
      return;
    }

    // Fetch recipient profile to check blockedUsers and fcmToken
    const recipientSnap = await db.collection('users').doc(recipientUid).get();
    if (!recipientSnap.exists) {
      console.log('[send-push] Dokumen penerima tidak ditemukan:', {
        recipientUid,
        chatId,
        senderUid,
      });
      res.status(200).json({ ok: true, skipped: 'recipient-not-found' });
      return;
    }

    const recipientData = recipientSnap.data() as {
      blockedUsers?: unknown;
      fcmToken?: unknown;
    };

    const blockedUsers = Array.isArray(recipientData.blockedUsers)
      ? (recipientData.blockedUsers as string[])
      : [];
    if (blockedUsers.includes(senderUid)) {
      res.status(200).json({ ok: true, skipped: 'blocked-sender' });
      return;
    }

    const token =
      typeof recipientData.fcmToken === 'string' ? recipientData.fcmToken.trim() : '';
    if (!token) {
      console.log('[send-push] fcmToken penerima tidak ditemukan:', {
        recipientUid,
        chatId,
        senderUid,
      });
      res.status(200).json({ ok: true, skipped: 'missing-fcm-token' });
      return;
    }

    const messageId = await getMessaging(app).send({
      token,
      notification: {
        title: senderName,
        body: messageText,
      },
      data: {
        chatId,
        senderUid,
      },
      android: {
        priority: 'high',
        notification: {
          sound: 'default',
        },
      },
    });

    res.status(200).json({ ok: true, messageId });
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    const message = err instanceof Error ? err.message : String(err);
    console.log('[send-push] Pengiriman FCM gagal:', { code, message });

    if (
      code === 'messaging/registration-token-not-registered' ||
      code === 'messaging/invalid-registration-token'
    ) {
      res.status(200).json({ ok: false, skipped: 'invalid-fcm-token' });
      return;
    }
    if (code.startsWith('auth/')) {
      res.status(401).json({ error: 'Invalid authentication token.' });
      return;
    }
    console.error('[send-push] Error detail:', err);
    res.status(500).json({ error: 'Failed to send push notification.' });
  }
}
