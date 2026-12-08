import { API_CONFIG } from '../../api/index.js';
import { notificationsApi } from '../../api/notifications/index.js';

/**
 * Real-time inbox events (Server-Sent Events from GET /api/notifications/stream), read with
 * fetch() so the request carries the X-DQA-Client header and the HttpOnly session cookies.
 *
 * The server ends the stream when the access token it was opened with expires or the session is
 * revoked; the client then renews the session through the API client (which refreshes the
 * cookies) and reconnects with backoff. Each (re)connection starts with a `ready` event, on which
 * the inbox is re-fetched, so events missed while offline are never lost.
 */

const MAX_BACKOFF_MS = 30_000;
const sleep = (ms, signal) =>
  new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      resolve();
    });
  });

/** Parses an SSE byte stream, calling onEvent(name, data) for each complete event. */
async function readEvents(body, onEvent) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return;
    buffer += decoder.decode(value, { stream: true }).replaceAll('\r\n', '\n');
    let end;
    while ((end = buffer.indexOf('\n\n')) >= 0) {
      const block = buffer.slice(0, end);
      buffer = buffer.slice(end + 2);
      let name = 'message';
      const data = [];
      for (const line of block.split('\n')) {
        if (line.startsWith('event:')) name = line.slice(6).trim();
        else if (line.startsWith('data:')) data.push(line.slice(5).trimStart());
      }
      if (!data.length) continue;
      try {
        onEvent(name, JSON.parse(data.join('\n')));
      } catch {
        /* malformed event: ignored */
      }
    }
  }
}

/**
 * Keeps a stream open until the returned function is called.
 * @param {(name: string, data: any) => void} onEvent
 * @returns {() => void} stop
 */
export function startInboxStream(onEvent) {
  const stop = new AbortController();
  let failures = 0;

  (async () => {
    while (!stop.signal.aborted) {
      try {
        const response = await fetch(`${API_CONFIG.apiUrl}/notifications/stream`, {
          headers: { Accept: 'text/event-stream', 'X-DQA-Client': 'web' },
          credentials: 'include',
          cache: 'no-store',
          signal: stop.signal,
        });
        if (response.ok && response.body) {
          failures = 0;
          await readEvents(response.body, onEvent);
        } else {
          failures += 1;
          // Expired access cookie: any API call refreshes the session (or signs out for good).
          if (response.status === 401) await notificationsApi.unreadCount().catch(() => {});
        }
      } catch {
        if (stop.signal.aborted) return;
        failures += 1;
      }
      // A clean end (token lifetime) reconnects quickly; repeated failures back off.
      const delay = failures === 0 ? 500 : Math.min(MAX_BACKOFF_MS, 1000 * 2 ** failures) + Math.random() * 500;
      await sleep(delay, stop.signal);
    }
  })();

  return () => stop.abort();
}
