import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PasscodeGate } from '../PasscodeGate';

describe('PasscodeGate', () => {
  it('submits the entered passcode and remember flag', async () => {
    const user = userEvent.setup();
    const onUnlock = vi.fn();

    render(
      <PasscodeGate
        brandName="Kilauea Heat Tennis"
        isConfigured={true}
        isLoading={false}
        errorMessage={null}
        onUnlock={onUnlock}
      />
    );

    const input = screen.getByLabelText(/team passcode/i);
    await user.type(input, 'heat2027');
    await user.click(screen.getByRole('button', { name: /view team schedule/i }));

    expect(onUnlock).toHaveBeenCalledWith('heat2027', true);
  });

  it('displays error feedback on invalid passcode', () => {
    render(
      <PasscodeGate
        brandName="Kilauea Heat Tennis"
        isConfigured={true}
        isLoading={false}
        errorMessage="Incorrect team passcode."
        onUnlock={vi.fn()}
      />
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Incorrect team passcode.');
  });

  it('does not render a sample schedule preview button when unconfigured', () => {
    render(
      <PasscodeGate
        brandName="Kilauea Heat Tennis"
        isConfigured={false}
        isLoading={false}
        errorMessage={null}
        onUnlock={vi.fn()}
      />
    );

    expect(screen.getByRole('status')).toHaveTextContent(/not connected yet/i);
    expect(screen.queryByRole('button', { name: /sample/i })).not.toBeInTheDocument();
  });
});
