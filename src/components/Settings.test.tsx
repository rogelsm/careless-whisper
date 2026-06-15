import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { Settings } from './Settings';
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
  recording_mode: 'toggle' as const,
  active_model: 'base',
  language: 'en',
  auto_paste: true,
  max_recording_seconds: 120,
  launch_at_login: false,
  overlay_position: 'top_center' as const,
  lower_volume_while_recording: false,
};

describe('Settings', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    const invokeImpl = (cmd: string) => {
      if (cmd === 'get_settings') return Promise.resolve(mockSettings);
      if (cmd === 'get_launch_at_login') return Promise.resolve(false);
      if (cmd === 'check_accessibility') return Promise.resolve(true);
      return Promise.resolve(undefined);
    };
    vi.mocked(invoke).mockImplementation(invokeImpl as typeof invoke);
    vi.mocked(listen).mockResolvedValue(vi.fn());
  });

  it('shows loading state initially', () => {
    // Don't resolve invoke yet
    vi.mocked(invoke).mockReturnValue(new Promise(() => {}));
    render(<Settings />);
    expect(screen.getByText('Loading…')).toBeInTheDocument();
  });

  it('calls invoke("get_settings") on mount', () => {
    render(<Settings />);
    expect(invoke).toHaveBeenCalledWith('get_settings');
  });

  it('calls invoke("get_launch_at_login") on mount', () => {
    render(<Settings />);
    expect(invoke).toHaveBeenCalledWith('get_launch_at_login');
  });

  it('calls invoke("check_accessibility") on mount', () => {
    render(<Settings />);
    expect(invoke).toHaveBeenCalledWith('check_accessibility');
  });

  it('renders all setting fields after loading', async () => {
    render(<Settings />);

    await waitFor(() => {
      expect(screen.queryByText('Loading…')).not.toBeInTheDocument();
    });

    // Hotkey input
    const hotkeyInput = screen.getByPlaceholderText('e.g. CmdOrCtrl+Shift+Space');
    expect(hotkeyInput).toBeInTheDocument();
    expect(hotkeyInput).toHaveValue('CmdOrCtrl+Shift+Space');

    // Recording mode select
    expect(screen.getByText('Recording Mode')).toBeInTheDocument();

    // Language select
    expect(screen.getByText('Language')).toBeInTheDocument();

    // Overlay position select
    expect(screen.getByText('Overlay Position')).toBeInTheDocument();

    // Max recording seconds
    expect(screen.getByText('Max Recording Duration (seconds)')).toBeInTheDocument();

    // Checkboxes
    expect(screen.getByText('Auto-paste after transcription')).toBeInTheDocument();
    expect(screen.getByText('Lower volume while recording')).toBeInTheDocument();
    expect(screen.getByText('Launch at login')).toBeInTheDocument();
  });

  it('renders the Save Settings button', async () => {
    render(<Settings />);

    await waitFor(() => {
      expect(screen.queryByText('Loading…')).not.toBeInTheDocument();
    });

    expect(screen.getByText('Save Settings')).toBeInTheDocument();
  });

  it('renders the app version', async () => {
    render(<Settings />);

    await waitFor(() => {
      expect(screen.getByText('v0.5.2')).toBeInTheDocument();
    });
  });

  it('renders the transcribe audio file section', async () => {
    render(<Settings />);

    await waitFor(() => {
      expect(screen.queryByText('Loading…')).not.toBeInTheDocument();
    });

    expect(screen.getByText('Transcribe Audio File')).toBeInTheDocument();
    expect(screen.getByText('Choose File')).toBeInTheDocument();
    expect(screen.getByText('Transcribe File')).toBeInTheDocument();
  });
});
