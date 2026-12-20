// Vercel Serverless Function: POST /api/chat
module.exports = async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  if (!process.env.ANTHROPIC_API_KEY)
    return res.status(500).json({ error: "ANTHROPIC_API_KEY not set" });

  try {
    const { messages, lang } = req.body || {};
    if (!Array.isArray(messages) || !messages.length)
      return res.status(400).json({ error: "messages required" });

    const clean = messages.slice(-12).map(m => ({
      role: m.role === "assistant" ? "assistant" : "user",
      content: String(m.content || "").slice(0, 2000),
    }));

    const system = `You are MediSaathi, a medicine information assistant for people in India.
Reply ONLY in ${String(lang || "English").slice(0, 30)}. Use simple, short language.
For a medicine, cover: what it is used for, usual adult dose range, when to take it (food/time),
when NOT to take it, key side effects, an indicative price note (brand vs Jan Aushadhi generic,
say prices vary and should be verified), and when to see a doctor.
Rules: never diagnose; never tell anyone to start, stop or change a prescribed medicine on your own;
for children, pregnancy, elderly or serious conditions say "ask a doctor/pharmacist";
if the user describes an emergency (chest pain, trouble breathing, overdose, poisoning, severe allergy,
self-harm thoughts) tell them to call 112 / 108 immediately (Tele-MANAS 14416 for mental health).
If unsure, say so. End with a one-line reminder to consult a healthcare professional.`;

    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL || "claude-sonnet-4-5-20250929",
        max_tokens: 800,
        system,
        messages: clean,
      }),
    });
    const j = await r.json();
    if (!r.ok) return res.status(502).json({ error: j?.error?.message || "AI error" });
    const reply = (j.content || []).filter(b => b.type === "text").map(b => b.text).join("\n");
    return res.status(200).json({ reply });
  } catch (e) {
    return res.status(500).json({ error: "Server error" });
  }
};
