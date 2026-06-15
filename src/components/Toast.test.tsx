import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Toast } from './Toast';

describe('Toast', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders the message when visible', () => {
    render(<Toast message="Hello world" visible={true} onDismiss={() => {}} />);
    expect(screen.getByText('Hello world')).toBeInTheDocument();
  });

  it('renders nothing when not visible', () => {
    const { container } = render(
      <Toast message="Hidden" visible={false} onDismiss={() => {}} />
    );
    expect(container.innerHTML).toBe('');
  });

  it('auto-dismisses after 6000ms', () => {
    const onDismiss = vi.fn();
    render(<Toast message="Auto dismiss" visible={true} onDismiss={onDismiss} />);

    expect(onDismiss).not.toHaveBeenCalled();

    vi.advanceTimersByTime(6000);

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('does not auto-dismiss before 6000ms', () => {
    const onDismiss = vi.fn();
    render(<Toast message="Wait" visible={true} onDismiss={onDismiss} />);

    vi.advanceTimersByTime(5999);

    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('calls onDismiss when dismiss button is clicked', async () => {
    vi.useRealTimers();
    const onDismiss = vi.fn();
    const user = userEvent.setup();
    render(<Toast message="Dismiss me" visible={true} onDismiss={onDismiss} />);

    const button = screen.getByRole('button');
    await user.click(button);

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('renders the dismiss button with times symbol', () => {
    render(<Toast message="Test" visible={true} onDismiss={() => {}} />);
    const button = screen.getByRole('button');
    expect(button).toBeInTheDocument();
    expect(button).toHaveTextContent('×');
  });
});
