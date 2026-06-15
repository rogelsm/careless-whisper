import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render } from '@testing-library/react';
import App from './App';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';

vi.mock('@tauri-apps/api/core');
vi.mock('@tauri-apps/api/event');
vi.mock('@tauri-apps/api/app', () => ({
  getVersion: vi.fn().mockResolvedValue('0.5.2'),
}));
vi.mock('@tauri-apps/plugin-dialog');
vi.mock('@tauri-apps/plugin-opener');

const mockSettings = {
  hotkey: 'CmdOrCtrl+Shift+Space',
  recording_mode: 'toggle',
  active_model: 'base',
  language: 'en',
  auto_paste: true,
  max_recording_seconds: 120,
  launch_at_login: false,
  overlay_position: 'top_center',
  lower_volume_while_recording: false,
};

describe('App', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Clear the Tauri internals to default to settings window
    window.__TAURI_INTERNALS__ = undefined;

    vi.mocked(invoke).mockImplementation(((cmd: string) => {
      if (cmd === 'get_settings') return Promise.resolve(mockSettings);
      if (cmd === 'get_launch_at_login') return Promise.resolve(false);
      if (cmd === 'check_accessibility') return Promise.resolve(true);
      if (cmd === 'list_models') return Promise.resolve([]);
      return Promise.resolve(undefined);
    }) as typeof invoke);

    vi.mocked(listen).mockResolvedValue(vi.fn());
  });

  it('renders without crashing', () => {
    const { container } = render(<App />);
    expect(container).toBeTruthy();
  });

  it('renders settings window by default', () => {
    const { container } = render(<App />);
    expect(container.querySelector('.settings-root')).toBeInTheDocument();
  });

  it('renders overlay window when label is "overlay"', () => {
    window.__TAURI_INTERNALS__ = {
      metadata: {
        currentWindow: {
          label: 'overlay',
        },
      },
    };

    const { container } = render(<App />);
    // Overlay starts in idle state, so no visible content
    expect(container.querySelector('.settings-root')).not.toBeInTheDocument();
  });
});
