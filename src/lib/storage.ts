type StorageArea = {
  get(keys: string[]): Promise<Record<string, unknown>>;
  set(items: Record<string, unknown>): Promise<void>;
  remove(keys: string[]): Promise<void>;
};

const storage: StorageArea | undefined =
  (globalThis as { chrome?: { storage?: { local?: StorageArea } } }).chrome?.storage?.local ??
  (globalThis as { browser?: { storage?: { local?: StorageArea } } }).browser?.storage?.local;

const KEY = "openrouterApiKey";

/**
 * True while this content script is still connected to its extension.
 * After the extension is reloaded/updated/disabled, content scripts already
 * injected into open tabs are orphaned: `runtime.id` becomes undefined and any
 * chrome.* call throws "Extension context invalidated". Guarding on this lets
 * us fail silently instead of surfacing an uncaught error. The tab just needs a
 * refresh to get a fresh content script.
 */
function isExtensionContextValid(): boolean {
  const runtime =
    (globalThis as { chrome?: { runtime?: { id?: string } } }).chrome?.runtime ??
    (globalThis as { browser?: { runtime?: { id?: string } } }).browser?.runtime;
  return typeof runtime?.id === "string";
}

export async function getApiKey(): Promise<string | undefined> {
  if (!storage || !isExtensionContextValid()) return undefined;
  try {
    const result = await storage.get([KEY]);
    const value = result[KEY];
    return typeof value === "string" && value ? value : undefined;
  } catch {
    return undefined;
  }
}

export async function setApiKey(key: string): Promise<void> {
  if (!storage || !isExtensionContextValid()) return;
  try {
    await storage.set({ [KEY]: key.trim() });
  } catch {
    // context invalidated; ignore
  }
}

export async function clearApiKey(): Promise<void> {
  if (!storage || !isExtensionContextValid()) return;
  try {
    await storage.remove([KEY]);
  } catch {
    // context invalidated; ignore
  }
}

export function openOptionsPage(): void {
  if (!isExtensionContextValid()) return;
  const runtime =
    (globalThis as { chrome?: { runtime?: { sendMessage?: (msg: unknown) => void } } }).chrome?.runtime ??
    (globalThis as { browser?: { runtime?: { sendMessage?: (msg: unknown) => void } } }).browser?.runtime;
  try {
    runtime?.sendMessage?.({ type: "openOptions" });
  } catch {
    // context invalidated; ignore
  }
}
