import { beforeEach, describe, expect, it, vi } from "vitest";

const KEY = "openrouterApiKey";

type FakeStore = { value?: string };

function installChrome(store: FakeStore, opts: { valid?: boolean } = {}) {
  const valid = opts.valid ?? true;
  (globalThis as Record<string, unknown>).chrome = {
    runtime: valid ? { id: "test-ext" } : {},
    storage: {
      local: {
        get: async (keys: string[]) => ({ [keys[0]]: store.value }),
        set: async (items: Record<string, unknown>) => {
          store.value = items[KEY] as string;
        },
        remove: async (keys: string[]) => {
          if (keys.includes(KEY)) store.value = undefined;
        },
      },
    },
  };
}

// storage.ts captures the storage area at module load, so re-import per test.
async function freshStorage() {
  vi.resetModules();
  return import("./storage");
}

beforeEach(() => {
  delete (globalThis as Record<string, unknown>).chrome;
  delete (globalThis as Record<string, unknown>).browser;
});

describe("storage round-trip", () => {
  it("saves, reads, and clears a trimmed key", async () => {
    const store: FakeStore = {};
    installChrome(store);
    const { getApiKey, setApiKey, clearApiKey } = await freshStorage();

    await setApiKey("  my-key  ");
    expect(store.value).toBe("my-key");
    expect(await getApiKey()).toBe("my-key");

    await clearApiKey();
    expect(await getApiKey()).toBeUndefined();
  });

  it("returns undefined for an empty stored value", async () => {
    const store: FakeStore = { value: "" };
    installChrome(store);
    const { getApiKey } = await freshStorage();
    expect(await getApiKey()).toBeUndefined();
  });
});

describe("context-invalidation guards", () => {
  it("getApiKey returns undefined when the extension context is invalid", async () => {
    const store: FakeStore = { value: "should-not-be-read" };
    installChrome(store, { valid: false });
    const { getApiKey } = await freshStorage();
    expect(await getApiKey()).toBeUndefined();
  });

  it("setApiKey is a no-op when the extension context is invalid", async () => {
    const store: FakeStore = {};
    installChrome(store, { valid: false });
    const { setApiKey } = await freshStorage();
    await setApiKey("new-key");
    expect(store.value).toBeUndefined();
  });

  it("getApiKey returns undefined when no storage API exists", async () => {
    const { getApiKey } = await freshStorage();
    expect(await getApiKey()).toBeUndefined();
  });
});
