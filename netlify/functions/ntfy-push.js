// Netlify Function: relays closed-app push notifications via ntfy.sh (no API keys required)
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

  const topics = Array.isArray(body.topics) ? body.topics : (body.topic ? [body.topic] : []);
  const validTopics = topics
    .map((t) => String(t || "").trim())
    .filter((t) => /^[A-Za-z0-9_-]{8,64}$/.test(t));

  if (!validTopics.length) {
    return json({ error: "No valid topics (8-64 chars, letters/numbers/_/-)" }, 400);
  }

  const title = String(body.title || "Direct").slice(0, 80);
  const message = String(body.body || "New message").slice(0, 300);
  const click = String(body.url || "").startsWith("https://") ? body.url : undefined;
  const priority = body.urgent ? 5 : 4;

  const results = await Promise.all(
    validTopics.map(async (topic) => {
      try {
        const r = await fetch("https://ntfy.sh/", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            topic,
            title,
            message,
            click,
            priority,
            tags: [body.urgent ? "telephone_receiver" : "speech_balloon"],
          }),
        });
        return { topic, ok: r.ok, status: r.status };
      } catch {
        return { topic, ok: false, status: 500 };
      }
    })
  );

  return json({ ok: results.some((r) => r.ok), results });
};
