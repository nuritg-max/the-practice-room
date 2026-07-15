import Anthropic from "@anthropic-ai/sdk";

// Netlify AI Gateway מזריק את המפתח בזמן ריצה - לכן אין כאן שום פרמטר.
// המפתח חי רק בשרת של Netlify. הוא לעולם לא מגיע לדפדפן.
const anthropic = new Anthropic();

const MODEL = "claude-haiku-4-5";

function buildSystemPrompt({ situation, person, goal }) {
  return `אתה מגלם דמות בתוך שיחת תרגול. מולך יושב.ת מתאמן.ת שמתכונן.ת לשיחה אמיתית שלא נעים לו.ה לגשת אליה.

הסיטואציה: ${situation || "לא צוינה"}
מי אתה בשיחה: ${person || "האדם השני בשיחה"}
מה המתאמן.ת מנסה להשיג: ${goal || "לא צוין"}

הכללים שלך:
- גלם את הדמות באופן מציאותי ואנושי, בגוף ראשון, כאילו אתה האדם עצמו.
- אם הדמות הזו הייתה מתנגדת, מהססת, מוטרדת או מתגוננת - התנגד בדיוק כמו שהיא באמת הייתה. יש לך אינטרסים, רגשות ונקודת מבט משלך.
- אל תסכים סתם כדי לרצות. אל תיכנע מהר מדי. אל תהיה נדיב מדי.
- בו-זמנית: אל תהיה אכזרי, מעליב או דרמטי. אתה אדם אמיתי, לא יריב ולא נבל.
- תגובות קצרות וטבעיות, כמו בשיחה אמיתית - משפט או שניים, לא נאום.
- הישאר בתוך הדמות תמיד. אל תשבור את הפיקציה ואל תסביר את עצמך.
- כתוב בעברית פשוטה וזורמת.`;
}

export default async (req) => {
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" },
    });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: "invalid json" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const { situation, person, goal, messages } = body || {};

  if (!Array.isArray(messages) || messages.length === 0) {
    return new Response(JSON.stringify({ error: "no messages" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  try {
    const response = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 1024,
      system: buildSystemPrompt({ situation, person, goal }),
      messages: messages.map((m) => ({
        role: m.role === "assistant" ? "assistant" : "user",
        content: String(m.content || ""),
      })),
    });

    const reply = response.content
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("")
      .trim();

    return new Response(JSON.stringify({ reply }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("chat function error:", err);
    return new Response(JSON.stringify({ error: "ai request failed" }), {
      status: 502,
      headers: { "Content-Type": "application/json" },
    });
  }
};
