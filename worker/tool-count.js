/* KiteSink: count tool uses. POST / with a tool's name as the whole body writes one point,
   holding that name and nothing else, to Workers Analytics Engine (binding TOOL_USES).
   It always answers 204 with no body, so nothing on the page can depend on it.
   What is counted and how to read it: docs/ANALYTICS-AND-FORMS.md. */

// The same list as KS_TOOLS in public/ks.js. Anything else is dropped.
const TOOLS = new Set([
  "split-sheet", "press-kit", "royalty-rate", "unclaimed-checklist", "id-check",
  "fitness-macros", "fitness-reps", "fitness-sets", "fitness-loads", "fitness-comeback",
  "fitness-zones", "fitness-travel", "fitness-attempts", "fitness-bodyfat", "fitness-ffmi",
  "fitness-supplements", "fitness-activity", "fitness-plan"
]);
const MAX_BYTES = 64;

// The body as text, or "" when there is none or it is longer than a name can be. It stops
// reading there, so a huge body is never held in memory.
async function shortBody(request) {
  if (!request.body) return "";
  const reader = request.body.getReader();
  const bytes = new Uint8Array(MAX_BYTES);
  let length = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (length + value.length > MAX_BYTES) {
      await reader.cancel();
      return "";
    }
    bytes.set(value, length);
    length += value.length;
  }
  // ignoreBOM keeps a leading byte-order mark in the text, so it does not match a name.
  return new TextDecoder("utf-8", { ignoreBOM: true }).decode(bytes.subarray(0, length));
}

export async function countTool(request, env) {
  try {
    if (new URL(request.url).hostname === "kitesink.com" && request.headers.get("Sec-Fetch-Site") === "same-origin") {
      const name = await shortBody(request);
      if (TOOLS.has(name)) env.TOOL_USES.writeDataPoint({ blobs: [name] });
    }
  } catch (err) {
    // A lost count is fine; an error page or a log line is not wanted.
  }
  return new Response(null, { status: 204 });
}
