import { afterEach, describe, expect, it, vi } from "vitest";
import { callOpenRouter } from "./openrouter";

function mockResponse(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("callOpenRouter request construction", () => {
  it("posts to the OpenRouter endpoint with the bearer key and model", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(mockResponse(200, { choices: [{ message: { content: "ok" } }] }));
    vi.stubGlobal("fetch", fetchMock);

    await callOpenRouter("test-key", "summarise", "some page content");

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://openrouter.ai/api/v1/chat/completions");
    expect(init.method).toBe("POST");
    expect(init.headers.Authorization).toBe("Bearer test-key");

    const payload = JSON.parse(init.body);
    expect(payload.model).toBe("anthropic/claude-haiku-4-5");
    expect(payload.messages[1].content).toBe("some page content");
  });

  it("formats the user message for the 'ask' action with source text and question", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(mockResponse(200, { choices: [{ message: { content: "ok" } }] }));
    vi.stubGlobal("fetch", fetchMock);

    await callOpenRouter("k", "ask", "the source", "what is it?");

    const payload = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(payload.messages[1].content).toContain("Source text:\nthe source");
    expect(payload.messages[1].content).toContain("Question: what is it?");
  });

  it("passes the abort signal through to fetch", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(mockResponse(200, { choices: [{ message: { content: "ok" } }] }));
    vi.stubGlobal("fetch", fetchMock);
    const controller = new AbortController();

    await callOpenRouter("k", "simplify", "content", undefined, controller.signal);

    expect(fetchMock.mock.calls[0][1].signal).toBe(controller.signal);
  });
});

describe("callOpenRouter error mapping", () => {
  const cases: Array<[number, string]> = [
    [401, "Invalid API key. Update it in extension settings."],
    [402, "Out of credits. Top up at openrouter.ai."],
    [429, "Rate limited. Try again in a moment."],
    [500, "Request failed (500)."],
  ];

  for (const [status, message] of cases) {
    it(`maps HTTP ${status} to a friendly message`, async () => {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(mockResponse(status, {})));
      await expect(callOpenRouter("k", "summarise", "content")).rejects.toThrow(message);
    });
  }

  it("throws when the response has no message content", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(mockResponse(200, { choices: [] })));
    await expect(callOpenRouter("k", "summarise", "content")).rejects.toThrow(
      "No response from model."
    );
  });

  it("returns the model text on success", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(mockResponse(200, { choices: [{ message: { content: "hello" } }] }))
    );
    await expect(callOpenRouter("k", "summarise", "content")).resolves.toBe("hello");
  });
});
