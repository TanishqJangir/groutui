const HOUR = 3_600_000;
const PER_VISITOR = 5;
const PER_DAY = 30;

let tries: { who: string; at: number }[] = [];

// Whether a visitor may send another request, and counts it if so. The daily total keeps a bot with many addresses
// from using up Resend's limit.
// shortcut: counted in the memory of each server, so a bot can get a few more through. Use a shared store if one does.
export function mayRequest(who: string, now = Date.now()) {
  tries = tries.filter(({ at }) => now - at < 24 * HOUR);
  const recent = tries.filter((entry) => entry.who === who && now - entry.at < HOUR);
  if (tries.length >= PER_DAY || recent.length >= PER_VISITOR) return false;
  tries.push({ who, at: now });
  return true;
}
