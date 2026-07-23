import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Button } from '../button.js';
import { Card, CardHeader, CardTitle, CardContent } from '../card.js';
import { Input } from '../input.js';
import { Label } from '../label.js';
import { Skeleton } from '../skeleton.js';

describe('Button', () => {
  it('renders with default variant and size', () => {
    render(<Button>Klick mich</Button>);
    const btn = screen.getByRole('button', { name: /klick mich/i });
    expect(btn).toBeInTheDocument();
    expect(btn).toHaveClass('bg-primary');
  });

  it('applies variant destructive', () => {
    render(<Button variant="destructive">Löschen</Button>);
    const btn = screen.getByRole('button', { name: /löschen/i });
    expect(btn).toHaveClass('bg-destructive');
  });

  it('applies size icon', () => {
    render(<Button size="icon" aria-label="Icon">★</Button>);
    const btn = screen.getByRole('button', { name: /icon/i });
    expect(btn).toHaveClass('h-10', 'w-10');
  });
});

describe('Card', () => {
  it('renders card with title and content', () => {
    render(
      <Card>
        <CardHeader>
          <CardTitle>Test Card</CardTitle>
        </CardHeader>
        <CardContent>Body</CardContent>
      </Card>,
    );
    expect(screen.getByText('Test Card')).toBeInTheDocument();
    expect(screen.getByText('Body')).toBeInTheDocument();
  });
});

describe('Input', () => {
  it('renders with placeholder', () => {
    render(<Input placeholder="Email" />);
    expect(screen.getByPlaceholderText('Email')).toBeInTheDocument();
  });

  it('forwards ref', () => {
    const ref = { current: null as HTMLInputElement | null };
    render(<Input ref={ref} />);
    expect(ref.current).toBeInstanceOf(HTMLInputElement);
  });
});

describe('Label', () => {
  it('renders as <label> with text', () => {
    render(<Label>Email</Label>);
    expect(screen.getByText('Email')).toBeInTheDocument();
    expect(screen.getByText('Email').tagName).toBe('LABEL');
  });
});

describe('Skeleton', () => {
  it('renders with animate-pulse class', () => {
    const { container } = render(<Skeleton data-testid="skeleton" />);
    const el = container.querySelector('[data-testid="skeleton"]');
    expect(el).toHaveClass('animate-pulse');
  });
});
