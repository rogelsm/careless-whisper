import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { listen } from '@tauri-apps/api/event';
import { useTauriEvents } from './useTauriEvents';

vi.mock('@tauri-apps/api/event');

describe('useTauriEvents', () => {
  let listenCallbacks: Map<string, (event: unknown) => void>;
  const mockUnlisten = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    listenCallbacks = new Map();

    vi.mocked(listen).mockImplementation(((eventName: string, callback: (event: unknown) => void) => {
      listenCallbacks.set(eventName, callback);
      return Promise.resolve(mockUnlisten);
    }) as typeof listen);
  });

  it('subscribes to all expected events', async () => {
    const handler = vi.fn();
    renderHook(() => useTauriEvents(handler));

    // Allow promises to resolve
    await vi.waitFor(() => {
      expect(listen).toHaveBeenCalledTimes(8);
    });

    const expectedEvents = [
      'recording-started',
      'recording-stopped',
      'transcription-complete',
      'transcription-error',
      'download-progress',
      'hotkey-start',
      'hotkey-stop',
      'backend-error',
    ];

    for (const eventName of expectedEvents) {
      expect(listen).toHaveBeenCalledWith(eventName, expect.any(Function));
    }
  });

  it('calls handler with recording-started event', async () => {
    const handler = vi.fn();
    renderHook(() => useTauriEvents(handler));

    await vi.waitFor(() => {
      expect(listenCallbacks.has('recording-started')).toBe(true);
    });

    act(() => {
      listenCallbacks.get('recording-started')!({});
    });

    expect(handler).toHaveBeenCalledWith({ type: 'recording-started' });
  });

  it('calls handler with recording-stopped event', async () => {
    const handler = vi.fn();
    renderHook(() => useTauriEvents(handler));

    await vi.waitFor(() => {
      expect(listenCallbacks.has('recording-stopped')).toBe(true);
    });

    act(() => {
      listenCallbacks.get('recording-stopped')!({});
    });

    expect(handler).toHaveBeenCalledWith({ type: 'recording-stopped' });
  });

  it('calls handler with transcription-complete event including text', async () => {
    const handler = vi.fn();
    renderHook(() => useTauriEvents(handler));

    await vi.waitFor(() => {
      expect(listenCallbacks.has('transcription-complete')).toBe(true);
    });

    act(() => {
      listenCallbacks.get('transcription-complete')!({ payload: { text: 'Hello world' } });
    });

    expect(handler).toHaveBeenCalledWith({ type: 'transcription-complete', text: 'Hello world' });
  });

  it('calls handler with transcription-error event including message', async () => {
    const handler = vi.fn();
    renderHook(() => useTauriEvents(handler));

    await vi.waitFor(() => {
      expect(listenCallbacks.has('transcription-error')).toBe(true);
    });

    act(() => {
      listenCallbacks.get('transcription-error')!({ payload: { message: 'Model not found' } });
    });

    expect(handler).toHaveBeenCalledWith({ type: 'transcription-error', message: 'Model not found' });
  });

  it('calls handler with download-progress event including model and percent', async () => {
    const handler = vi.fn();
    renderHook(() => useTauriEvents(handler));

    await vi.waitFor(() => {
      expect(listenCallbacks.has('download-progress')).toBe(true);
    });

    act(() => {
      listenCallbacks.get('download-progress')!({ payload: { model: 'base', percent: 42 } });
    });

    expect(handler).toHaveBeenCalledWith({ type: 'download-progress', model: 'base', percent: 42 });
  });

  it('calls handler with hotkey-start event', async () => {
    const handler = vi.fn();
    renderHook(() => useTauriEvents(handler));

    await vi.waitFor(() => {
      expect(listenCallbacks.has('hotkey-start')).toBe(true);
    });

    act(() => {
      listenCallbacks.get('hotkey-start')!({});
    });

    expect(handler).toHaveBeenCalledWith({ type: 'hotkey-start' });
  });

  it('calls handler with hotkey-stop event', async () => {
    const handler = vi.fn();
    renderHook(() => useTauriEvents(handler));

    await vi.waitFor(() => {
      expect(listenCallbacks.has('hotkey-stop')).toBe(true);
    });

    act(() => {
      listenCallbacks.get('hotkey-stop')!({});
    });

    expect(handler).toHaveBeenCalledWith({ type: 'hotkey-stop' });
  });

  it('calls handler with backend-error event including message', async () => {
    const handler = vi.fn();
    renderHook(() => useTauriEvents(handler));

    await vi.waitFor(() => {
      expect(listenCallbacks.has('backend-error')).toBe(true);
    });

    act(() => {
      listenCallbacks.get('backend-error')!({ payload: { message: 'Something went wrong' } });
    });

    expect(handler).toHaveBeenCalledWith({ type: 'backend-error', message: 'Something went wrong' });
  });

  it('cleans up listeners on unmount', async () => {
    const handler = vi.fn();
    const { unmount } = renderHook(() => useTauriEvents(handler));

    await vi.waitFor(() => {
      expect(listen).toHaveBeenCalledTimes(8);
    });

    // Allow microtasks to flush so unlisteners are stored
    await new Promise((resolve) => setTimeout(resolve, 0));

    unmount();

    // Each subscription's unlisten should be called
    expect(mockUnlisten).toHaveBeenCalledTimes(8);
  });
});
