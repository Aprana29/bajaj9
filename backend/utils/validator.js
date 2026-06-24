/**
 * Validates a single edge string.
 * Valid format: exactly X->Y where X and Y are single uppercase A-Z letters.
 * X and Y must be different.
 */
function isValidEdge(entry) {
  if (typeof entry !== "string") return false;
  const trimmed = entry.trim();
  // Must match exactly: single uppercase letter, ->, single uppercase letter
  const regex = /^[A-Z]->[A-Z]$/;
  if (!regex.test(trimmed)) return false;
  // A->A is invalid (self-loop)
  const [from, to] = trimmed.split("->");
  if (from === to) return false;
  return true;
}

/**
 * Parses a valid edge into { from, to }
 */
function parseEdge(entry) {
  const trimmed = entry.trim();
  const [from, to] = trimmed.split("->");
  return { from, to, raw: trimmed };
}

module.exports = { isValidEdge, parseEdge };