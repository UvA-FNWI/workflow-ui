import "@testing-library/jest-dom/vitest";

const storage = new Map<string, string>();

const localStorageMock: Storage = {
    get length() {
        return storage.size;
    },
    clear() {
        storage.clear();
    },
    getItem(key: string) {
        return storage.get(key) ?? null;
    },
    key(index: number) {
        return [...storage.keys()][index] ?? null;
    },
    removeItem(key: string) {
        storage.delete(key);
    },
    setItem(key: string, value: string) {
        storage.set(key, value);
    },
};

if (typeof globalThis.localStorage === "undefined") {
    Object.defineProperty(globalThis, "localStorage", {
        value: localStorageMock,
        configurable: true,
    });
}
