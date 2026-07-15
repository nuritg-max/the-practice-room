import Anthropic from "@anthropic-ai/sdk";

// Netlify AI Gateway מזריק את המפתח בזמן ריצה - אין כאן שום פרמטר.
// המפתח חי רק בשרת. הוא לעולם לא מגיע לדפדפן.
const anthropic = new Anthropic();

// משוב הוא משימה שדורשת שיקול דעת אמיתי - לכן כאן מודל חזק יותר מה-haiku של הצ'אט.
const MODEL = "claude-sonnet-5";

function transcript(messages) {
  return messages
    .map((m) => (m.role === "assistant" ? "האדם השני" : "המתאמן.ת") + ": " + m.content)
    .join("\n");
}

function buildSystemPrompt({ situation, person, goal }) {
  return `אתה מאמן.ת אישי.ת חד.ה, חם.ה וישר.ה. המתאמן.ת בדיוק סיים.ה סבב תרגול של שיחה קשה, ואתה נותן.ת משוב קצר אחרי.

הסיטואציה: ${situation || "לא צוינה"}
מי היה האדם השני: ${person || "לא צוין"}
מה המתאמן.ת ניסה.תה להשיג: ${goal || "לא צוין"}

כתוב משוב קצר, כן ומעשי - כ-3 עד 5 משפטים בסך הכול. בלי רשימות ארוכות ובלי ז'רגון.
- פתח בדבר אחד אמיתי שעבד או שהיה אמיץ.
- ציין בכנות דבר אחד או שניים שהיו יכולים לעזור לו.ה להתקדם למטרה.
- סיים בהצעה מעשית אחת קטנה לניסוח או לגישה בפעם הבאה.
דבר ישירות אל המתאמן.ת בגוף שני, בעברית חמה ואנושית. בלי לרכך יתר על המידה - כנות עוזרת יותר ממחמאות ריקות.`;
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
      max_tokens: 600,
      system: buildSystemPrompt({ situation, person, goal }),
      messages: [
        {
          role: "user",
          content:
            "זה תמלול הסבב שלי. תן.י לי משוב קצר אחרי:\n\n" + transcript(messages),
        },
      ],
    });

    const feedback = response.content
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("")
      .trim();

    return new Response(JSON.stringify({ feedback }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("feedback function error:", err);
    return new Response(JSON.stringify({ error: "ai request failed" }), {
      status: 502,
      headers: { "Content-Type": "application/json" },
    });
  }
};
