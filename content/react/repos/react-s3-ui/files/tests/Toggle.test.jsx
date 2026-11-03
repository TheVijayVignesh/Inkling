import { fireEvent, render, screen } from '@testing-library/react';
import { Toggle } from '../src';
import { describe, expect, it } from './harness';

describe('Toggle', () => {
  it('starts off unless told otherwise', () => {
    render(<Toggle label="Sound" />);
    expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe('false');
  });

  it('keeps its own state when uncontrolled', () => {
    render(<Toggle label="Sound" />);
    fireEvent.click(screen.getByRole('switch'));
    expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe('true');
  });

  it('tells the parent and follows the parent when controlled', () => {
    const seen = [];
    render(<Toggle label="Sound" checked={false} onChange={(next) => seen.push(next)} />);
    fireEvent.click(screen.getByRole('switch'));
    expect(seen.join()).toBe('true');
    expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe('false');
  });
});
