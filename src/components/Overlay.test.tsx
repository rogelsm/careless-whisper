import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { Overlay } from './Overlay';
import type { AppEvent } from '../hooks/useTauriEvents';

// Capture the handler passed to useTauriEvents so we can call it in tests
let eventHandler: ((event: AppEvent) => void) | null = null;

vi.mock('../hooks/useTauriEvents', () => ({
  useTauriEvents: (handler: (event: AppEvent) => void) => {
    eventHandler = handler;
  },
}));

vi.mock('@tauri-apps/api/event');
vi.mock('@tauri-apps/api/core');

describe('Overlay', () => {
  beforeEach(() => {
    eventHandler = null;
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders nothing in idle state', () => {
    const { container } = render(<Overlay />);
    expect(container.innerHTML).toBe('');
  });

  it('shows timer when recording', () => {
    render(<Overlay />);
    expect(eventHandler).not.toBeNull();

    act(() => {
      eventHandler!({ type: 'recording-started' });
    });

    expect(screen.getByText('00:00')).toBeInTheDocument();
  });

  it('increments timer during recording', () => {
    render(<Overlay />);

    act(() => {
      eventHandler!({ type: 'recording-started' });
    });

    act(() => {
      vi.advanceTimersByTime(3000);
    });

    expect(screen.getByText('00:03')).toBeInTheDocument();
  });

  it('shows transcribing text when recording stops', () => {
    render(<Overlay />);

    act(() => {
      eventHandler!({ type: 'recording-started' });
    });

    act(() => {
      eventHandler!({ type: 'recording-stopped' });
    });

    expect(screen.getByText('Transcribing…')).toBeInTheDocument();
  });

  it('shows error message on transcription error', () => {
    render(<Overlay />);

    act(() => {
      eventHandler!({
        type: 'transcription-error',
        message: 'Model not found',
      });
    });

    expect(screen.getByText('Model not found')).toBeInTheDocument();
  });

  it('returns to idle after transcription completes', () => {
    const { container } = render(<Overlay />);

    act(() => {
      eventHandler!({ type: 'recording-started' });
    });
    act(() => {
      eventHandler!({ type: 'recording-stopped' });
    });
    act(() => {
      eventHandler!({ type: 'transcription-complete', text: 'hello' });
    });

    expect(container.querySelector('.overlay-root')).toBeNull();
  });

  it('has recording-dot element during recording state', () => {
    const { container } = render(<Overlay />);

    act(() => {
      eventHandler!({ type: 'recording-started' });
    });

    expect(container.querySelector('.recording-dot')).toBeInTheDocument();
  });

  it('has spinner element during transcribing state', () => {
    const { container } = render(<Overlay />);

    act(() => {
      eventHandler!({ type: 'recording-started' });
    });
    act(() => {
      eventHandler!({ type: 'recording-stopped' });
    });

    expect(container.querySelector('.spinner')).toBeInTheDocument();
  });
});
