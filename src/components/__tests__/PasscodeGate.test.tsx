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
        onEnterDemo={vi.fn()}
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
        onEnterDemo={vi.fn()}
      />
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Incorrect team passcode.');
  });

  it('offers demo preview button when Apps Script URL is not configured', async () => {
    const user = userEvent.setup();
    const onEnterDemo = vi.fn();

    render(
      <PasscodeGate
        brandName="Kilauea Heat Tennis"
        isConfigured={false}
        isLoading={false}
        errorMessage={null}
        onUnlock={vi.fn()}
        onEnterDemo={onEnterDemo}
      />
    );

    await user.click(screen.getByRole('button', { name: /preview with sample schedule/i }));
    expect(onEnterDemo).toHaveBeenCalledTimes(1);
  });
});
