import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { reply, type SolveRequest } from './solver/worker';

// jsdom has no web workers, so this one solves in place.
class FakeWorker {
  onmessage: ((event: { data: unknown }) => void) | null = null;
  onerror: (() => void) | null = null;
  stopped = false;
  postMessage(request: SolveRequest) {
    queueMicrotask(() => {
      if (!this.stopped) act(() => this.onmessage?.({ data: reply(request) }));
    });
  }
  terminate() {
    this.stopped = true;
  }
}

const shownPieces = () =>
  [...screen.getByRole('img').querySelectorAll('[data-piece]')].map((g) => g.getAttribute('data-piece'));
/** The squares that have a piece on them. */
const onBoard = () =>
  screen.queryAllByRole('button', { name: /, piece / }).map((square) => square.getAttribute('aria-label')!.split(',')[0]);
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

describe('App', () => {
  beforeEach(() => {
    vi.stubGlobal('Worker', FakeWorker);
    vi.stubGlobal('scrollTo', vi.fn());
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

  it('plays: places, turns and takes off a piece', () => {
    render(<App />);
    click('Play');
    click('Piece I');
    click('Jan, empty');
    expect(onBoard()).toEqual(['Jan', 'Jul', '1', '8']);
    click('Turn');
    expect(onBoard()).toEqual(['Jan', 'Feb', 'Mar', 'Apr']);
    click('Dec, leave open');
    expect(screen.getByText('Dec has to stay open.')).toBeInTheDocument();
    click('Take off');
    expect(onBoard()).toEqual([]);
  });

  it('tells whether the board can still be finished, and what to take off', async () => {
    render(<App />);
    click('Play');
    // On Jul to Oct it cuts off seven squares, which no pieces can fill.
    click('Piece I');
    click('Turn');
    click('Jul, empty');
    click('Can I still finish from here?');
    expect(await screen.findByText('Not from here. Take off I and you can.')).toBeInTheDocument();
    click('Take off');
    expect(screen.queryByText(/Not from here/)).not.toBeInTheDocument();
    click('Can I still finish from here?');
    expect(await screen.findByText('Yes. There are 765 ways to finish from here.')).toBeInTheDocument();
  });

  it('finishes with help, keeps the game, and leaves the streak alone', async () => {
    const { unmount } = render(<App />);
    click('Play');
    click('Rough side');
    click('Can I still finish from here?');
    for (let i = 0; i < 10; i++) {
      await screen.findByText(/^Yes/);
      click('Place one piece for me');
    }
    expect(screen.getByText(/Solved, with help/)).toBeInTheDocument();
    expect(onBoard()).toHaveLength(47);
    expect(screen.getByText('0 days')).toBeInTheDocument();
    unmount();
    render(<App />);
    expect(onBoard()).toHaveLength(47);
    click('Calendar');
    expect(await screen.findByRole('button', { name: /^Friday, December 25: 25 ways, .*, solved$/ })).toBeInTheDocument();
  });

  it('runs the clock only after the first piece', () => {
    vi.useFakeTimers();
    try {
      render(<App />);
      click('Play');
      act(() => vi.advanceTimersByTime(5000));
      expect(screen.getByText('0:00')).toBeInTheDocument();
      click('Piece I');
      click('Jan, empty');
      act(() => vi.advanceTimersByTime(65000));
      expect(screen.getByText('1:05')).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('opens a day from the calendar', async () => {
    render(<App />);
    click('Calendar');
    fireEvent.click(await screen.findByRole('button', { name: /^Monday, October 5:/ }));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Monday, October 5, 2026');
    expect(screen.getByRole('button', { name: 'Play' })).toHaveAttribute('aria-pressed', 'true');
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
