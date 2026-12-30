/**
 * A link is only real if it actually goes somewhere. A "#" placeholder
 * in projects.js would otherwise render as a button that
 * jumps to the top of the page and does nothing else — worse than showing
 * no button at all.
 */
export function isRealLink(href) {
  if (typeof href !== "string") return false;
  const trimmed = href.trim();
  return trimmed !== "" && trimmed !== "#";
}
