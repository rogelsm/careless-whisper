import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { ModelManager } from './ModelManager';
import { invoke } from '@tauri-apps/api/core';

vi.mock('@tauri-apps/api/core');
vi.mock('@tauri-apps/api/event');
vi.mock('../hooks/useTauriEvents', () => ({
  useTauriEvents: vi.fn(),
}));

const mockModels = [
  { name: 'tiny', disk_size_mb: 75, ram_mb: 390, is_downloaded: true },
  { name: 'base', disk_size_mb: 142, ram_mb: 500, is_downloaded: true },
  { name: 'small', disk_size_mb: 466, ram_mb: 1000, is_downloaded: false },
  { name: 'large', disk_size_mb: 3094, ram_mb: 3900, is_downloaded: false },
];

describe('ModelManager', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(invoke).mockImplementation(((cmd: string) => {
      if (cmd === 'list_models') return Promise.resolve(mockModels);
      return Promise.resolve(undefined);
    }) as typeof invoke);
  });

  it('renders the heading', () => {
    render(<ModelManager activeModel="base" />);
    expect(screen.getByText('Whisper Models')).toBeInTheDocument();
  });

  it('calls invoke("list_models") on mount', () => {
    render(<ModelManager activeModel="base" />);
    expect(invoke).toHaveBeenCalledWith('list_models');
  });

  it('renders model list after loading', async () => {
    render(<ModelManager activeModel="base" />);

    await waitFor(() => {
      expect(screen.getByText('tiny')).toBeInTheDocument();
    });

    expect(screen.getByText('base')).toBeInTheDocument();
    expect(screen.getByText('small')).toBeInTheDocument();
    expect(screen.getByText('large')).toBeInTheDocument();
  });

  it('shows Download button for models not downloaded', async () => {
    render(<ModelManager activeModel="base" />);

    await waitFor(() => {
      expect(screen.getByText('small')).toBeInTheDocument();
    });

    const downloadButtons = screen.getAllByText('Download');
    expect(downloadButtons).toHaveLength(2); // small and large
  });

  it('shows active indicator for the active model', async () => {
    render(<ModelManager activeModel="base" />);

    await waitFor(() => {
      expect(screen.getByText('base')).toBeInTheDocument();
    });

    expect(screen.getByText('✓ Active')).toBeInTheDocument();
  });

  it('shows Use button for downloaded non-active models', async () => {
    render(<ModelManager activeModel="base" />);

    await waitFor(() => {
      expect(screen.getByText('tiny')).toBeInTheDocument();
    });

    const useButtons = screen.getAllByText('Use');
    expect(useButtons).toHaveLength(1); // only tiny (base is active)
  });

  it('shows Delete button for downloaded models', async () => {
    render(<ModelManager activeModel="base" />);

    await waitFor(() => {
      expect(screen.getByText('tiny')).toBeInTheDocument();
    });

    const deleteButtons = screen.getAllByText('Delete');
    expect(deleteButtons).toHaveLength(2); // tiny and base
  });

  it('displays model sizes correctly', async () => {
    render(<ModelManager activeModel="base" />);

    await waitFor(() => {
      expect(screen.getByText('tiny')).toBeInTheDocument();
    });

    // large model (3094 MB) should be shown as GB
    expect(screen.getByText(/3\.0 GB/)).toBeInTheDocument();
  });
});
