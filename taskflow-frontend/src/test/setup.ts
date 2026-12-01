// Runs before every test file (see `test.setupFiles` in vite.config.ts).
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Adds readable assertions such as toBeInTheDocument() (the import above).
// Removes what each test rendered, so the next test starts from an empty page.
// Testing Library only does this by itself when Vitest globals are on; ours are off.
afterEach(cleanup);

// RTK Query turns '/api/health' into a Request before calling fetch. A browser
// completes a relative URL with the page's address; Node's Request (used under
// jsdom) does not, and throws "Failed to parse URL". This test-only version
// completes it with jsdom's page address, as a browser would.
class BrowserLikeRequest extends Request {
  constructor(input: RequestInfo | URL, init?: RequestInit) {
    super(
      typeof input === 'string' ? new URL(input, window.location.href) : input,
      init,
    );
  }
}
globalThis.Request = BrowserLikeRequest;
