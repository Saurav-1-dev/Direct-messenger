// Netlify Function: resolves instagram.com/share/... redirects to the real /reel/ or /p/ URL
const ALLOWED_IG_HOSTS = new Set([
  "instagram.com",
  "www.instagram.com",
  "m.instagram.com",
  "instagr.am",
]);

function json(data, status = 200) {
  return {
    statusCode: status,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  };
}

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return json({ error: "POST only" }, 405);

  let body;
  try {
    body = JSON.parse(event.body || "{}");
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }

  const rawUrl = String(body.url || "").trim();
  let current;
  try {
    current = new URL(rawUrl);
  } catch {
    return json({ error: "Invalid URL" }, 400);
  }

  if (current.protocol !== "https:" || !ALLOWED_IG_HOSTS.has(current.hostname.toLowerCase())) {
    return json({ error: "Only Instagram HTTPS URLs allowed" }, 400);
  }

  try {
    let finalUrl = current.toString();
    for (let i = 0; i < 5; i++) {
      const res = await fetch(finalUrl, {
        method: "GET",
        redirect: "manual",
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; DirectRelay/1.0)",
          "Accept": "text/html,application/xhtml+xml",
        },
      });
      const loc = res.headers.get("location");
      if (loc && res.status >= 300 && res.status < 400) {
        const next = new URL(loc, finalUrl);
        if (!ALLOWED_IG_HOSTS.has(next.hostname.toLowerCase())) break;
        finalUrl = next.toString();
        if (/\/(?:reel|reels|p|tv)\/[A-Za-z0-9_-]+/i.test(finalUrl)) break;
      } else {
        break;
      }
    }
    return json({ url: finalUrl });
  } catch (err) {
    return json({ error: "Resolve failed", url: rawUrl }, 502);
  }
};
