import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import { Button } from '../src';
import { describe, expect, it } from './harness';

describe('Button', () => {
  it('shows its children', () => {
    render(<Button>Save</Button>);
    expect(screen.getByRole('button').textContent).toBe('Save');
  });

  it('is disabled and busy while loading', () => {
    render(<Button loading>Save</Button>);
    const button = screen.getByRole('button');
    expect(button.disabled).toBe(true);
    expect(button.getAttribute('aria-busy')).toBe('true');
    expect(button.textContent).toBe('Working…');
  });

  it('passes a ref to the button element', () => {
    const ref = createRef();
    render(<Button ref={ref}>Save</Button>);
    expect(ref.current).toBe(screen.getByRole('button'));
  });
});
