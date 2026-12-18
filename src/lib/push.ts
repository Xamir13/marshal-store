import {
  createCipheriv,
  createECDH,
  createHmac,
  createPrivateKey,
  randomBytes,
  sign,
} from "node:crypto";
import { db } from "@/lib/db";

export type PushNotice = {
  title: string;
  body: string;
  url?: string;
};

function decodeBase64Url(value: string) {
  return Buffer.from(value.replace(/-/g, "+").replace(/_/g, "/"), "base64");
}

function encodeBase64Url(value: Buffer) {
  return value.toString("base64url");
}

function hmac(key: Buffer, value: Buffer) {
  return createHmac("sha256", key).update(value).digest();
}

function hkdfExtract(salt: Buffer, inputKeyMaterial: Buffer) {
  return hmac(salt.length ? salt : Buffer.alloc(32), inputKeyMaterial);
}

function hkdfExpand(pseudorandomKey: Buffer, info: Buffer, length: number) {
  let previous = Buffer.alloc(0);
  let output = Buffer.alloc(0);
  let counter = 1;

  while (output.length < length) {
    previous = hmac(
      pseudorandomKey,
      Buffer.concat([previous, info, Buffer.from([counter])])
    );
    output = Buffer.concat([output, previous]);
    counter += 1;
  }

  return output.subarray(0, length);
}

function createVapidAuthorization(endpoint: string) {
  const publicKeyEncoded = process.env.VAPID_PUBLIC_KEY;
  const privateKeyEncoded = process.env.VAPID_PRIVATE_KEY;
  if (!publicKeyEncoded || !privateKeyEncoded) {
    throw new Error("VAPID keys are not configured");
  }

  const publicKey = decodeBase64Url(publicKeyEncoded);
  const privateKeyBytes = decodeBase64Url(privateKeyEncoded);
  if (publicKey.length !== 65 || privateKeyBytes.length !== 32 || publicKey[0] !== 4) {
    throw new Error("VAPID key format is invalid");
  }

  const privateKey = createPrivateKey({
    key: {
      kty: "EC",
      crv: "P-256",
      x: encodeBase64Url(publicKey.subarray(1, 33)),
      y: encodeBase64Url(publicKey.subarray(33, 65)),
      d: encodeBase64Url(privateKeyBytes),
    },
    format: "jwk",
  });

  const audience = new URL(endpoint).origin;
  const header = encodeBase64Url(Buffer.from(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const claims = encodeBase64Url(
    Buffer.from(
      JSON.stringify({
        aud: audience,
        exp: Math.floor(Date.now() / 1000) + 12 * 60 * 60,
        sub: process.env.VAPID_SUBJECT || "https://github.com/Xamir13/marshal-store",
      })
    )
  );
  const unsigned = `${header}.${claims}`;
  const signature = sign("sha256", Buffer.from(unsigned), {
    key: privateKey,
    dsaEncoding: "ieee-p1363",
  });

  return `vapid t=${unsigned}.${encodeBase64Url(signature)}, k=${publicKeyEncoded}`;
}

function encryptPushPayload(payload: string, p256dh: string, auth: string) {
  const userPublicKey = decodeBase64Url(p256dh);
  const authSecret = decodeBase64Url(auth);
  if (userPublicKey.length !== 65 || userPublicKey[0] !== 4 || authSecret.length < 16) {
    throw new Error("Push subscription key format is invalid");
  }

  const serverKeyAgreement = createECDH("prime256v1");
  serverKeyAgreement.generateKeys();
  const serverPublicKey = serverKeyAgreement.getPublicKey();
  const sharedSecret = serverKeyAgreement.computeSecret(userPublicKey);

  const authPrk = hkdfExtract(authSecret, sharedSecret);
  const keyInfo = Buffer.concat([
    Buffer.from("WebPush: info\0", "utf8"),
    userPublicKey,
    serverPublicKey,
  ]);
  const inputKeyMaterial = hkdfExpand(authPrk, keyInfo, 32);

  const salt = randomBytes(16);
  const prk = hkdfExtract(salt, inputKeyMaterial);
  const contentEncryptionKey = hkdfExpand(
    prk,
    Buffer.from("Content-Encoding: aes128gcm\0", "utf8"),
    16
  );
  const nonce = hkdfExpand(
    prk,
    Buffer.from("Content-Encoding: nonce\0", "utf8"),
    12
  );

  const cipher = createCipheriv("aes-128-gcm", contentEncryptionKey, nonce);
  const plaintext = Buffer.concat([Buffer.from(payload, "utf8"), Buffer.from([2])]);
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final(), cipher.getAuthTag()]);

  const recordSize = Buffer.alloc(4);
  recordSize.writeUInt32BE(4096, 0);
  return Buffer.concat([
    salt,
    recordSize,
    Buffer.from([serverPublicKey.length]),
    serverPublicKey,
    encrypted,
  ]);
}

export async function notifyUser(userId: string, notice: PushNotice) {
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) return;

  const subscriptions = await db.pushSubscription.findMany({ where: { userId } });
  const payload = JSON.stringify({
    title: notice.title,
    body: notice.body,
    url: notice.url || "/account",
  });

  await Promise.all(
    subscriptions.map(async (subscription) => {
      try {
        const authorization = createVapidAuthorization(subscription.endpoint);
        const body = encryptPushPayload(payload, subscription.p256dh, subscription.auth);
        const response = await fetch(subscription.endpoint, {
          method: "POST",
          headers: {
            Authorization: authorization,
            "Content-Encoding": "aes128gcm",
            "Content-Type": "application/octet-stream",
            TTL: "86400",
            Urgency: "normal",
          },
          body,
          cache: "no-store",
        });

        if (response.status === 404 || response.status === 410) {
          await db.pushSubscription.delete({ where: { id: subscription.id } }).catch(() => {});
        } else if (!response.ok) {
          console.warn("BLUE_HOME_PUSH_PROVIDER_REJECTED", response.status, new URL(subscription.endpoint).host);
        }
      } catch (error) {
        console.error("BLUE_HOME_PUSH_DELIVERY_ERROR", error);
      }
    })
  );
}

export async function notifyAdmins(notice: PushNotice) {
  const admins = await db.user.findMany({
    where: { role: "ADMIN", isDisabled: false },
    select: { id: true },
  });
  await Promise.all(admins.map((admin) => notifyUser(admin.id, notice)));
}
