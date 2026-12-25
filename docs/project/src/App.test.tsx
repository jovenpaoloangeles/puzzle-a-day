import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { solve } from './solver/solver';
import type { SolveRequest } from './solver/worker';

// jsdom has no web workers, so this one solves in place.
class FakeWorker {
  onmessage: ((event: { data: unknown }) => void) | null = null;
  onerror: (() => void) | null = null;
  stopped = false;
  postMessage({ open, side }: SolveRequest) {
    queueMicrotask(() => {
      if (!this.stopped) act(() => this.onmessage?.({ data: solve(open, side) }));
    });
  }
  terminate() {
    this.stopped = true;
  }
}

const shownPieces = () =>
  [...screen.getByRole('img').querySelectorAll('[data-piece]')].map((g) => g.getAttribute('data-piece'));
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

describe('App', () => {
  beforeEach(() => {
    vi.stubGlobal('Worker', FakeWorker);
    localStorage.clear();
    window.history.replaceState(null, '', '#2026-12-25');
  });
  afterEach(() => vi.unstubAllGlobals());

  it('hides the solution until asked, then shows one piece at a time', async () => {
    render(<App />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Friday, December 25, 2026');
    await screen.findByText('765 ways to solve this day');
    expect(shownPieces()).toEqual([]);

    click('Show one piece');
    expect(shownPieces()).toHaveLength(1);
    click('Show all');
    expect(shownPieces()).toHaveLength(10);
    click('Start over');
    expect(shownPieces()).toEqual([]);
  });

  it('shows and hides the piece that is tapped', async () => {
    render(<App />);
    await screen.findByText(/765 ways/);
    click('Piece G');
    expect(shownPieces()).toEqual(['G']);
    click('Piece G');
    expect(shownPieces()).toEqual([]);
  });

  it('remembers the side, and says when a day cannot be solved', async () => {
    window.history.replaceState(null, '', '#2026-12-21');
    const { unmount } = render(<App />);
    click('Smooth side');
    await screen.findByText(/can’t be solved/);
    expect(screen.getByRole('button', { name: 'Show one piece' })).toBeDisabled();
    unmount();
    render(<App />);
    expect(screen.getByRole('button', { name: 'Smooth side' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('starts afresh on another day, and puts it in the address', async () => {
    render(<App />);
    await screen.findByText(/765 ways/);
    click('Show all');
    click('Next day');
    expect(window.location.hash).toBe('#2026-12-26');
    await screen.findByText(/ways to solve/);
    expect(shownPieces()).toEqual([]);
    click('Today');
    expect(window.location.hash).toBe('');
  });

  it('follows a changed link, and ignores half a year in the date field', async () => {
    render(<App />);
    const field = screen.getByLabelText('Date');
    fireEvent.change(field, { target: { value: '0002-12-25' } });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('2026');
    fireEvent.change(field, { target: { value: '2027-05-31' } });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('May 31, 2027');
    window.history.replaceState(null, '', '#2028-02-29');
    fireEvent(window, new HashChangeEvent('hashchange'));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('February 29, 2028');
    await screen.findByText(/to solve/);
  });

  it('says so when the solver cannot start', async () => {
    vi.stubGlobal('Worker', class extends FakeWorker {
      postMessage() {
        queueMicrotask(() => act(() => this.onerror?.()));
      }
    });
    window.history.replaceState(null, '', '#2026-03-03');
    render(<App />);
    expect(await screen.findByText('The solver could not start')).toBeInTheDocument();
  });
});
