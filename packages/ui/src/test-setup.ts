import React from 'react';

import '@testing-library/jest-dom';
import { vi } from 'vitest';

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

if (typeof globalThis.localStorage === 'undefined') {
  Object.defineProperty(globalThis, 'localStorage', {
    value: localStorageMock,
    configurable: true,
  });
}

// Global mock for Icon component to prevent sprite loading issues in all tests
vi.mock('./components/Icon', () => ({
  Icon: ({ name, ...props }: { name: string; [key: string]: unknown }) =>
    React.createElement(
      'div',
      {
        'data-testid': `icon-${name}`,
        'data-icon': name,
        ...props,
      },
      name
    ),
}));

// Also mock the sprite loading functionality
vi.mock('./components/Icon/spriteData', () => ({
  loadSprite: vi.fn().mockResolvedValue(undefined),
  SPRITE_ID: 'datanose-ui-icon-sprite',
}));
