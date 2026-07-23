import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { App } from '../App';

describe('wirtschaft-webapp smoke-test', () => {
  it('renders app shell with QueryClientProvider', () => {
    render(<App />);
    expect(screen.getByTestId('app-shell')).toBeInTheDocument();
  });

  it('displays MVP-Init message', () => {
    render(<App />);
    expect(screen.getByText(/WIRtschaft Webapp/)).toBeInTheDocument();
  });
});
