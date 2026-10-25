// Test-Setup für @wirtschaft/webapp
// Mockt Browser-APIs die jsdom nicht hat (matchMedia für next-themes, ResizeObserver, localStorage)

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => true,
  }),
});

// axe-core benötigt für die Ligatur-Erkennung ein 2D-Canvas, das jsdom nicht implementiert.
Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
  writable: true,
  value: function (this: HTMLCanvasElement) {
    return {
      canvas: this,
      measureText: (text: string) => ({ width: text.length * 30 }),
      fillText: () => {},
      clearRect: () => {},
      getImageData: (_x: number, _y: number, width: number, height: number) => ({
        data: new Uint8ClampedArray(Math.max(1, width * height * 4)).fill(255),
      }),
    };
  },
});

// jsdom wirft bei Pseudo-Elementen; axe kann die Basis-Styles trotzdem auswerten.
const nativeGetComputedStyle = window.getComputedStyle.bind(window);
Object.defineProperty(window, 'getComputedStyle', {
  writable: true,
  value: (element: Element) => nativeGetComputedStyle(element),
});

// In-memory localStorage mock (jsdom's localStorage sometimes fails in test environments)
const storage = new Map<string, string>();
const localStorageMock = {
  getItem: (key: string) => storage.get(key) ?? null,
  setItem: (key: string, value: string) => { storage.set(key, String(value)); },
  removeItem: (key: string) => { storage.delete(key); },
  clear: () => { storage.clear(); },
  key: (i: number) => Array.from(storage.keys())[i] ?? null,
  get length() { return storage.size; },
};
Object.defineProperty(window, 'localStorage', { writable: true, value: localStorageMock });

class MockResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
(globalThis as unknown as { ResizeObserver: typeof MockResizeObserver }).ResizeObserver = MockResizeObserver;

class MockIntersectionObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords(): unknown[] { return []; }
}
(globalThis as unknown as { IntersectionObserver: typeof MockIntersectionObserver }).IntersectionObserver = MockIntersectionObserver;
