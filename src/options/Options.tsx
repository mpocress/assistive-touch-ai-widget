import { useState, useEffect } from "react";
import { getApiKey, setApiKey, clearApiKey } from "../lib/storage";

export function Options() {
  const [key, setKey] = useState("");
  const [savedKey, setSavedKey] = useState<string | undefined>(undefined);
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");

  useEffect(() => {
    getApiKey().then((k) => {
      setSavedKey(k);
      if (k) setKey(k);
    });
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!key.trim()) return;
    setStatus("saving");
    await setApiKey(key);
    setSavedKey(key);
    setStatus("saved");
    setTimeout(() => setStatus("idle"), 2000);
  }

  async function handleClear() {
    await clearApiKey();
    setKey("");
    setSavedKey(undefined);
    setStatus("idle");
  }

  const maskedKey = savedKey ? `${savedKey.slice(0, 8)}…${savedKey.slice(-4)}` : "";
  const buttonLabel =
    status === "saving" ? "Saving…" : status === "saved" ? "Saved ✓" : "Save";

  return (
    <div className="options-shell">
      <div className="options-card">
        <h1>Assistive Touch AI</h1>
        <p className="options-sub">
          Bring your own OpenRouter API key. Your key stays in this browser — never sent to any
          server other than OpenRouter itself.
        </p>

        <form onSubmit={handleSave}>
          <label className="options-label" htmlFor="apikey">
            OpenRouter API key
          </label>
          <input
            id="apikey"
            type="password"
            placeholder="sk-or-v1-…"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            autoComplete="off"
            spellCheck={false}
            className="options-input"
          />
          <div className="options-actions">
            <button type="submit" className="options-btn-primary" disabled={!key.trim()}>
              {buttonLabel}
            </button>
            {savedKey && (
              <button type="button" className="options-btn-link" onClick={handleClear}>
                Remove key
              </button>
            )}
          </div>
        </form>

        {savedKey && status !== "saved" && (
          <p className="options-status">
            Current key: <code>{maskedKey}</code>
          </p>
        )}

        <hr className="options-hr" />

        <h2>How to get a key</h2>
        <ol className="options-steps">
          <li>
            Sign up at{" "}
            <a href="https://openrouter.ai" target="_blank" rel="noopener noreferrer">
              openrouter.ai
            </a>
          </li>
          <li>
            Open{" "}
            <a href="https://openrouter.ai/keys" target="_blank" rel="noopener noreferrer">
              openrouter.ai/keys
            </a>{" "}
            and click <strong>Create Key</strong>
          </li>
          <li>Copy the key and paste it above</li>
          <li>Add a few dollars of credit on OpenRouter — Claude Haiku is inexpensive</li>
        </ol>

        <p className="options-foot">
          Read aloud doesn&apos;t need a key — it uses your browser&apos;s built-in speech engine.
        </p>
      </div>
    </div>
  );
}
