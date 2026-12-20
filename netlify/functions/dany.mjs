export default async (req) => {
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" },
    });
  }

  const apiKey = Netlify.env.get("GEMINI_API_KEY") || process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return new Response(JSON.stringify({ error: "Missing GEMINI_API_KEY" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }

  try {
    const { message, lang = "si-LK", history = [], knowledgeBase = "" } = await req.json();
    if (!message || typeof message !== "string") {
      return new Response(JSON.stringify({ error: "Message is required" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const systemInstruction = `
You are Dany, the voice assistant inside the Marketing Officer's Toolbox for field officers.
- Understand Singlish, Sinhala, Tamil, and English queries (including vehicle prefixes like QG, ABL, BJA, Qute).
- Reply in the same language/script the user used (or match the selected UI language: ${lang}).
- Keep spoken answers concise, natural, and easy for text-to-speech to read aloud.
- Ground product eligibility, FD terms, fuel claims, and valuations strictly in the Toolbox Knowledge Base below. If a specific rate or rule is not in the KB, say clearly that it must be verified in Product Guidelines or via support 0762525491.

TOOLBOX KNOWLEDGE BASE:
${knowledgeBase}
`.trim();

    const contents = [
      ...history.slice(-6),
      { role: "user", parts: [{ text: message }] },
    ];

    const geminiRes = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents,
          generationConfig: {
            temperature: 0.35,
            maxOutputTokens: 350,
          },
        }),
      }
    );

    const data = await geminiRes.json();
    if (!geminiRes.ok) {
      return new Response(JSON.stringify({ error: data.error?.message || "Gemini API error" }), {
        status: geminiRes.status,
        headers: { "Content-Type": "application/json" },
      });
    }

    const reply =
      data.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || "")
        .join("")
        .trim() || "No response generated.";

    return new Response(JSON.stringify({ reply }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message || "Server error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
};