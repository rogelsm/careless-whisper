import { vi } from 'vitest';

const unlisten = vi.fn();

export const listen = vi.fn().mockResolvedValue(unlisten);
export const emit = vi.fn().mockResolvedValue(undefined);
