/**
 * MapView Test (Welle #P.8)
 *
 * Testet Tile-Provider-Selection (OpenFreeMap vs MapTiler).
 * Map-Rendering selbst wird nicht getestet (MapLibre braucht WebGL).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mocks müssen VOR dem Import von MapView gesetzt werden
const mockMap = {
  on: vi.fn((event, cb) => {
    if (event === 'load') setTimeout(() => cb(), 0);
  }),
  addControl: vi.fn(),
  remove: vi.fn(),
};

const workerState = vi.hoisted(() => ({ url: '' }));

vi.mock('maplibre-gl', () => ({
  Map: vi.fn().mockImplementation(() => mockMap),
  NavigationControl: vi.fn(),
  setWorkerUrl: (url: string) => {
    workerState.url = url;
  },
}));

import { render, screen, waitFor } from '@testing-library/react';
import { TestProviders } from '@/__tests__/TestProviders';
import { MapView } from '../MapView';

describe('MapView (Welle #P.8)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('registers the bundled maplibre worker before creating a map', () => {
    expect(workerState.url).toEqual(expect.stringContaining('maplibre'));
  });

  it('renders the map container', () => {
    render(
      <TestProviders>
        <MapView center={{ lat: 47.66, lng: 9.18 }} />
      </TestProviders>
    );
    expect(screen.getByTestId('map-view')).toBeInTheDocument();
  });

  it('uses OpenFreeMap when VITE_MAPTILER_KEY is not set', async () => {
    const { Map } = await import('maplibre-gl');
    render(
      <TestProviders>
        <MapView center={{ lat: 47.66, lng: 9.18 }} />
      </TestProviders>
    );
    await waitFor(() => {
      expect(Map).toHaveBeenCalled();
    });
    const style = (Map as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0].style;
    expect(style).toContain('tiles.openfreemap.org');
  });
});
