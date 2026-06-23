const ENDPOINT = "https://openrouter.ai/api/v1/chat/completions";
const MODEL = "anthropic/claude-haiku-4-5";

const PROMPTS = {
  summarise:
    "You are a concise summariser. Given any text, return 3–5 bullet points capturing the key ideas. Use plain English. No preamble, no trailing explanation — only the bullets, one per line.",
  simplify:
    "You rewrite text in plain, accessible English. Reduce jargon, shorten sentences, and explain technical terms in everyday language. Preserve the original meaning faithfully. Return only the rewritten text — no preamble, no labels, no commentary.",
  ask: 'You are a helpful assistant that answers questions strictly based on provided source text. If the answer is not in the text, say "That information isn\'t in the provided text." Be concise — 2–4 sentences maximum.',
} as const;

export type AIAction = keyof typeof PROMPTS;

export async function callOpenRouter(
  apiKey: string,
  action: AIAction,
  content: string,
  question?: string,
  signal?: AbortSignal
): Promise<string> {
  let userMessage = content.trim();
  if (action === "ask" && question) {
    userMessage = `Source text:\n${content.trim()}\n\nQuestion: ${question.trim()}`;
  }

  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "https://michaelpocress.com",
      "X-Title": "Assistive Touch AI Widget",
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        { role: "system", content: PROMPTS[action] },
        { role: "user", content: userMessage },
      ],
      temperature: 0.3,
      max_tokens: 600,
    }),
    signal,
  });

  if (!res.ok) {
    if (res.status === 401) throw new Error("Invalid API key. Update it in extension settings.");
    if (res.status === 402) throw new Error("Out of credits. Top up at openrouter.ai.");
    if (res.status === 429) throw new Error("Rate limited. Try again in a moment.");
    throw new Error(`Request failed (${res.status}).`);
  }

  const data: { choices?: Array<{ message?: { content?: string } }> } = await res.json();
  const text = data?.choices?.[0]?.message?.content;
  if (!text) throw new Error("No response from model.");
  return text;
}
