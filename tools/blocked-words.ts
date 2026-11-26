/**
 * Words that ad blockers match in URLs. A script or file whose URL contains
 * one of these can be silently blocked, and one failed module import blanks
 * the whole app (that is how Monkeytype broke in the user's Chrome).
 *
 * A word is checked against the stem plus common suffixes, so "tracking",
 * "banners" and "advertising" are caught too, while "trackday" is not.
 */
const BLOCKED =
  /^(ads|advert(s|ising|isement|isements)?|analytics|track(s|er|ers|ing)?|telemetry|sentry|beacons?|pixels?|banners?)$/;

/** Splits a path or URL into lowercase words (on punctuation and camelCase). */
export function pathWords(value: string): string[] {
  return value
    .split(/[^A-Za-z0-9]+/)
    .flatMap((part) => part.split(/(?<=[a-z0-9])(?=[A-Z])/))
    .filter(Boolean)
    .map((w) => w.toLowerCase());
}

/** The blocked words found in a path or URL (empty when it is safe). */
export function blockedWordsIn(value: string): string[] {
  return pathWords(value).filter((w) => BLOCKED.test(w));
}
