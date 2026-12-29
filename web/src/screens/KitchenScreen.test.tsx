import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { KitchenScreen } from './KitchenScreen.tsx';

// A fresh cache per test, with retries off so a failing request fails at once.
function renderWithQueryClient(ui: React.ReactElement) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);
}

function mockFetch(fetchImpl: () => Promise<Response>) {
  vi.stubGlobal('fetch', vi.fn(fetchImpl));
}

describe('KitchenScreen', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows a loading message while the kitchen loads', () => {
    mockFetch(() => new Promise(() => {})); // never answers

    renderWithQueryClient(<KitchenScreen />);

    expect(screen.getByText('Opening your kitchen…')).toBeInTheDocument();
  });

  it('shows the kitchen name and the empty state', async () => {
    mockFetch(() => Promise.resolve(Response.json({ id: 1, name: 'Our kitchen' })));

    renderWithQueryClient(<KitchenScreen />);

    expect(await screen.findByRole('heading', { name: 'Our kitchen' })).toBeInTheDocument();
    expect(screen.getByText(/no recipes yet/i)).toBeInTheDocument();
  });

  it('shows an error with a retry button that loads the kitchen again', async () => {
    mockFetch(() => Promise.resolve(Response.json({ message: 'Boom' }, { status: 500 })));

    renderWithQueryClient(<KitchenScreen />);

    expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't reach your kitchen.");

    mockFetch(() => Promise.resolve(Response.json({ id: 1, name: 'Our kitchen' })));
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('heading', { name: 'Our kitchen' })).toBeInTheDocument();
  });
});
