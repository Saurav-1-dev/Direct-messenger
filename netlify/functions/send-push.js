// Netlify Function: optional native FCM push notifications (requires FIREBASE_SERVICE_ACCOUNT env var)
const admin = require("firebase-admin");

function json(data, status = 200) {
  return {
    statusCode: status,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  };
}

function getAdmin() {
  if (admin.apps.length) return admin;
  const raw = (process.env.FIREBASE_SERVICE_ACCOUNT || "").trim();
  if (!raw) return null;
  const serviceAccount = JSON.parse(raw);
  if (!serviceAccount.project_id || !serviceAccount.private_key) return null;
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
  return admin;
}

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return json({ error: "POST only" }, 405);

  let fb;
  try {
    fb = getAdmin();
  } catch (err) {
    return json({ ok: false, error: "Invalid FIREBASE_SERVICE_ACCOUNT JSON" }, 500);
  }
  if (!fb) {
    return json({ ok: false, error: "FCM not configured (set FIREBASE_SERVICE_ACCOUNT)" }, 501);
  }

  try {
    const { tokens, title, body, url } = JSON.parse(event.body || "{}");
    if (!Array.isArray(tokens) || tokens.length === 0) {
      return json({ ok: false, error: "No tokens provided" }, 400);
    }

    const message = {
      tokens,
      notification: {
        title: title || "Direct",
        body: body || "New message",
      },
      data: {
        url: url || "./",
      },
      webpush: {
        fcmOptions: {
          link: url || "./",
        },
      },
    };

    const response = await fb.messaging().sendEachForMulticast(message);
    return json({
      ok: response.successCount > 0,
      successCount: response.successCount,
      failureCount: response.failureCount,
    });
  } catch (err) {
    console.error("FCM push error:", err);
    return json({ ok: false, error: err.message }, 500);
  }
};
