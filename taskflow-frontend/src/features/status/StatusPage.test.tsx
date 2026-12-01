import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Providers } from '../../app/providers.tsx';
import { makeStore } from '../../app/store.ts';
import { StatusPage } from './StatusPage.tsx';

/** Renders the page with a fresh, empty store, as the app would. */
function renderStatusPage() {
  render(
    <Providers store={makeStore()}>
      <StatusPage />
    </Providers>,
  );
}

/** Makes the next fetch answer with this status and JSON body. */
function answerWith(status: number, body: unknown) {
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  );
}

describe('StatusPage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows "API reachable" when the health check answers ok', async () => {
    answerWith(200, { status: 'ok', database: 'up' });
    renderStatusPage();

    expect(await screen.findByText('API reachable')).toBeInTheDocument();
  });

  it('says the database is down when the health check answers 503', async () => {
    answerWith(503, { status: 'error', database: 'down' });
    renderStatusPage();

    expect(
      await screen.findByText('API reachable, but the database is down'),
    ).toBeInTheDocument();
  });

  it('shows "API not reachable" when the request fails', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(
      new TypeError('Failed to fetch'),
    );
    renderStatusPage();

    expect(await screen.findByText('API not reachable')).toBeInTheDocument();
  });
});
