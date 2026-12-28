import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from './App.tsx';

describe('App', () => {
  it('shows the app name as a heading', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: /miam/i })).toBeInTheDocument();
  });
});
