/**
 * Checks for launch streams and the T+ clock.
 * Run from the repo root:
 *   npx esbuild tests/launch-live.test.ts --bundle --platform=node --format=esm --outfile=/tmp/launch-live.mjs && node /tmp/launch-live.mjs
 */
import { formatElapsed, launchStream } from "../src/lib/domain/launch-live";

let failures = 0;
let passes = 0;
function check(name: string, ok: boolean, detail = "") {
  if (ok) passes++;
  else failures++;
  console.log((ok ? "PASS  " : "FAIL  ") + name + (detail ? "  [" + detail + "]" : ""));
}

const NOW = Date.parse("2026-12-10T12:00:00Z");
const inOneHour = new Date(NOW + 3600_000).toISOString();

// X-only: the card must get an external link, not an embed
{
  const s = launchStream([{ url: "https://x.com/SpaceX/status/1", priority: 1 }], inOneHour, NOW);
  check("X-only stream: external link kept", s !== null && s.url === "https://x.com/SpaceX/status/1");
  check("X-only stream: no in-app embed", s !== null && s.embedUrl === null);
}

// Both present: YouTube wins even when X has the higher priority
{
  const s = launchStream(
    [
      { url: "https://x.com/SpaceX/status/1", priority: 1 },
      { url: "https://www.youtube.com/watch?v=abc123", priority: 2 },
    ],
    inOneHour,
    NOW,
  );
  check("both present: YouTube is preferred", s !== null && s.embedUrl === "https://www.youtube.com/embed/abc123?rel=0", JSON.stringify(s));
}

// Other platforms are redirected, never embedded
{
  const s = launchStream([{ url: "https://www.twitch.tv/spacex", priority: 1 }], inOneHour, NOW);
  check("other platform: redirected to the live video", s !== null && s.url === "https://www.twitch.tv/spacex" && s.embedUrl === null);
}

// youtu.be short links embed
{
  const s = launchStream([{ url: "https://youtu.be/xyz789", priority: 1 }], inOneHour, NOW);
  check("youtu.be link embeds", s !== null && s.embedUrl === "https://www.youtube.com/embed/xyz789?rel=0");
}

// Insecure and malformed links are skipped
{
  check("plain http link is skipped", launchStream([{ url: "http://insecure.example/x" }], inOneHour, NOW) === null);
  check("malformed link is skipped", launchStream([{ url: "not a url" }], inOneHour, NOW) === null);
  check("no videos gives null", launchStream([], inOneHour, NOW) === null);
}

// Time window
{
  const threeDaysAhead = new Date(NOW + 3 * 86400_000).toISOString();
  check("too early (3 days ahead): no stream", launchStream([{ url: "https://x.com/a/status/1" }], threeDaysAhead, NOW) === null);
  check("too early but reported live: stream shown", launchStream([{ url: "https://x.com/a/status/1" }], threeDaysAhead, NOW, true) !== null);
  const tenDaysAgo = new Date(NOW - 10 * 86400_000).toISOString();
  check("long after the event: no stream", launchStream([{ url: "https://x.com/a/status/1" }], tenDaysAgo, NOW) === null);
}

// T+ clock
{
  check("T+ at zero reads 00:00", formatElapsed(0) === "T+ 00:00", formatElapsed(0));
  check("T+ under an hour reads mm:ss", formatElapsed(59_000) === "T+ 00:59", formatElapsed(59_000));
  check("T+ over an hour reads h:mm:ss", formatElapsed(3_725_000) === "T+ 1:02:05", formatElapsed(3_725_000));
  check("T+ never shows a negative value", formatElapsed(-5_000) === "T+ 00:00", formatElapsed(-5_000));
  check("T+ has no template placeholders", !formatElapsed(3_725_000).includes("{") && !formatElapsed(3_725_000).includes("\\"));
}

console.log("\n" + passes + " passed, " + failures + " failed");
if (failures > 0) process.exitCode = 1;
