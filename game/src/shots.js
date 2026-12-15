// Screenshot states: ?shot=<mode> freezes the countdown at a chosen, readable
// moment so screenshots are real renders of the game's own code mid-play.
export const SHOT_MODES = ["start", "play", "hint", "late", "clear", "done", "garden", "cover"];

export function parseShot(search) {
  const query = search !== undefined
    ? search
    : (typeof window !== "undefined" ? window.location.search : "");
  const mode = new URLSearchParams(query).get("shot");
  return mode !== null && SHOT_MODES.includes(mode) ? mode : null;
}
