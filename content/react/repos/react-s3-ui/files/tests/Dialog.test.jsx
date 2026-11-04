import { fireEvent, render, screen } from '@testing-library/react';
import { Button, Dialog } from '../src';
import { describe, expect, it } from './harness';

describe('Dialog', () => {
  it('renders nothing while closed', () => {
    render(<Dialog open={false} onClose={() => {}} title="Settings" />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('is labelled by its title and drawn into the body', () => {
    const { container } = render(<Dialog open onClose={() => {}} title="Settings" />);
    const dialog = screen.getByRole('dialog', { name: 'Settings' });
    expect(container.contains(dialog)).toBe(false);
    expect(document.body.contains(dialog)).toBe(true);
  });

  it('closes on Escape', () => {
    let closes = 0;
    render(<Dialog open onClose={() => (closes += 1)} title="Settings" />);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(closes).toBe(1);
  });

  it('closes when the backdrop is clicked', () => {
    let closes = 0;
    render(<Dialog open onClose={() => (closes += 1)} title="Settings" />);
    fireEvent.click(screen.getByRole('dialog').parentElement);
    expect(closes).toBe(1);
  });

  it('stays open when the click is inside the panel', () => {
    let closes = 0;
    render(
      <Dialog open onClose={() => (closes += 1)} title="Settings">
        <Button>Inside</Button>
      </Dialog>,
    );
    fireEvent.click(screen.getByText('Inside'));
    expect(closes).toBe(0);
  });
});
