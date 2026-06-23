import { useState, useRef, useEffect, useCallback } from "react";
import type { Action, AIAction, WidgetState } from "../types";
import { callOpenRouter } from "../lib/openrouter";
import { getApiKey, openOptionsPage } from "../lib/storage";

function getInitialPos() {
  return {
    x: Math.max(window.innerWidth - 72, 0),
    y: Math.max(window.innerHeight - 72, 0),
  };
}

function getPageText(): string {
  // Prefer the main content region so summaries aren't dominated by nav,
  // cookie banners, and footer chrome. Skip empty/placeholder regions (e.g. an
  // empty <main> or a "Loading..." stub) and fall back to the full body.
  for (const selector of ["article", "main", "[role='main']"]) {
    const el = document.querySelector<HTMLElement>(selector);
    const text = el?.innerText.trim();
    if (text && text.length >= 200) return text;
  }
  return document.body.innerText.trim();
}

function getContent(): string {
  const sel = window.getSelection()?.toString().trim() ?? "";
  if (sel.length >= 30) return sel.slice(0, 3000);
  return getPageText().slice(0, 3000);
}

const LOADING_LABELS: Record<AIAction, string> = {
  summarise: "Summarising...",
  simplify: "Simplifying...",
  ask: "Thinking...",
};

const RESULT_LABELS: Record<AIAction, string> = {
  summarise: "Summary",
  simplify: "Simpler version",
  ask: "Answer",
};

export function Widget() {
  const [wstate, setWstate] = useState<WidgetState>("idle");
  const [action, setAction] = useState<Action>("summarise");
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const [question, setQuestion] = useState("");
  const [paused, setPaused] = useState(false);
  const [pos, setPos] = useState(getInitialPos);

  const dragging = useRef(false);
  const dragOffset = useRef({ x: 0, y: 0 });
  const hasDragged = useRef(false);
  const abortRef = useRef<AbortController | null>(null);

  const onFabMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (e.button !== 0) return;
      dragging.current = true;
      hasDragged.current = false;
      dragOffset.current = { x: e.clientX - pos.x, y: e.clientY - pos.y };
      e.preventDefault();
    },
    [pos]
  );

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!dragging.current) return;
      hasDragged.current = true;
      setPos({
        x: Math.min(Math.max(e.clientX - dragOffset.current.x, 0), window.innerWidth - 48),
        y: Math.min(Math.max(e.clientY - dragOffset.current.y, 0), window.innerHeight - 48),
      });
    };
    const onUp = () => {
      dragging.current = false;
    };
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
    return () => {
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
    };
  }, []);

  useEffect(() => {
    return () => {
      window.speechSynthesis?.cancel();
      abortRef.current?.abort();
    };
  }, []);

  function stopSpeech() {
    window.speechSynthesis?.cancel();
    setPaused(false);
  }

  function reset() {
    abortRef.current?.abort();
    stopSpeech();
    setWstate("idle");
    setResult("");
    setError("");
    setQuestion("");
  }

  async function callApi(act: AIAction, q?: string) {
    setAction(act);
    setError("");
    setResult("");

    const apiKey = await getApiKey();
    if (!apiKey) {
      setAction(act);
      setWstate("needs-key");
      return;
    }

    const content = getContent();
    if (content.length < 50) {
      setError("Select more text — at least 50 characters.");
      setWstate("result");
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setWstate("loading");

    try {
      const text = await callOpenRouter(apiKey, act, content, q, controller.signal);
      setResult(text);
    } catch (err) {
      if (controller.signal.aborted) return;
      setError(err instanceof Error ? err.message : "Something went wrong.");
    }
    if (controller.signal.aborted) return;
    setWstate("result");
  }

  function startReadAloud() {
    if (!window.speechSynthesis) {
      setAction("read-aloud");
      setError("Your browser does not support speech synthesis.");
      setWstate("result");
      return;
    }
    const content = getContent();
    if (!content) {
      setAction("read-aloud");
      setError("No text found on this page.");
      setWstate("result");
      return;
    }
    stopSpeech();
    const utterance = new SpeechSynthesisUtterance(content);
    utterance.rate = 1.0;
    utterance.onend = () => {
      setWstate("expanded");
      setPaused(false);
    };
    utterance.onerror = () => {
      setWstate("expanded");
      setPaused(false);
    };
    window.speechSynthesis.speak(utterance);
    setAction("read-aloud");
    setPaused(false);
    setWstate("reading");
  }

  function togglePauseResume() {
    if (paused) {
      window.speechSynthesis.resume();
      setPaused(false);
    } else {
      window.speechSynthesis.pause();
      setPaused(true);
    }
  }

  function handleFabClick() {
    if (hasDragged.current) return;
    if (wstate === "idle") setWstate("expanded");
  }

  const aiAction: AIAction = action === "read-aloud" ? "summarise" : action;
  const loadingLabel = LOADING_LABELS[aiAction];
  const resultLabel = action === "read-aloud" ? "Read aloud" : RESULT_LABELS[aiAction];

  return (
    <div className="widget-root" style={{ left: pos.x, top: pos.y }}>
      {wstate === "expanded" && (
        <div className="panel panel-actions">
          <button className="panel-close-corner" onClick={reset}>×</button>
          <div className="action-grid">
            <button className="action-tile" onClick={() => callApi("summarise")}>
              <div className="action-tile-icon">Σ</div>
              <span className="action-tile-label">Summarise</span>
            </button>
            <button className="action-tile" onClick={() => callApi("simplify")}>
              <div className="action-tile-icon">✎︎</div>
              <span className="action-tile-label">Simplify</span>
            </button>
            <button
              className="action-tile"
              onClick={() => { setAction("ask"); setWstate("ask-input"); }}
            >
              <div className="action-tile-icon">?</div>
              <span className="action-tile-label">Ask</span>
            </button>
            <button className="action-tile" onClick={startReadAloud}>
              <div className="action-tile-icon">♪︎</div>
              <span className="action-tile-label">Read aloud</span>
            </button>
          </div>
        </div>
      )}

      {wstate === "ask-input" && (
        <div className="panel">
          <div className="panel-header">
            <span className="panel-header-title">Ask a question</span>
            <button className="panel-close" onClick={reset}>×</button>
          </div>
          <input
            autoFocus
            className="panel-input"
            placeholder="What would you like to know?"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && question.trim()) callApi("ask", question.trim());
            }}
          />
          <button
            className="panel-submit"
            onClick={() => question.trim() && callApi("ask", question.trim())}
          >
            Ask
          </button>
        </div>
      )}

      {wstate === "loading" && (
        <div className="panel">
          <div className="panel-loading">
            <div className="spinner" />
            <span className="panel-loading-text">{loadingLabel}</span>
          </div>
        </div>
      )}

      {wstate === "reading" && (
        <div className="panel">
          <div className="panel-header">
            <span className="panel-header-title">Reading aloud</span>
            <button className="panel-close" onClick={reset}>×</button>
          </div>
          <div className="reading-controls">
            <button className="panel-submit" onClick={togglePauseResume}>
              {paused ? "Resume" : "Pause"}
            </button>
            <button
              className="panel-back"
              onClick={() => { stopSpeech(); setWstate("expanded"); }}
            >
              Stop
            </button>
          </div>
        </div>
      )}

      {wstate === "needs-key" && (
        <div className="panel">
          <div className="panel-header">
            <span className="panel-header-title">Set up your API key</span>
            <button className="panel-close" onClick={reset}>×</button>
          </div>
          <p className="panel-message">
            Add an OpenRouter API key to enable Summarise, Simplify, and Ask. Read aloud works
            without one.
          </p>
          <div className="reading-controls">
            <button className="panel-submit" onClick={openOptionsPage}>
              Open settings
            </button>
            <button className="panel-back" onClick={() => setWstate("expanded")}>
              Back
            </button>
          </div>
        </div>
      )}

      {wstate === "result" && (
        <div className="panel">
          <div className="panel-header">
            <span className="panel-header-title">{resultLabel}</span>
            <button className="panel-close" onClick={reset}>×</button>
          </div>
          {error ? (
            <p className="panel-error">{error}</p>
          ) : (
            <p className="panel-result">{result}</p>
          )}
          <button className="panel-back" onClick={() => setWstate("expanded")}>
            Back
          </button>
        </div>
      )}

      <div
        className="fab"
        onMouseDown={onFabMouseDown}
        onClick={handleFabClick}
      >
        <div className="fab-inner">
          <svg className="fab-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M6.7 11.8A6.5 6.5 0 0 1 17.3 11.8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" opacity="0.92" />
            <path d="M3.4 9.5A10.5 10.5 0 0 1 20.6 9.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" opacity="0.5" />
            <circle cx="12" cy="15.5" r="2.6" fill="currentColor" />
          </svg>
        </div>
      </div>
    </div>
  );
}
