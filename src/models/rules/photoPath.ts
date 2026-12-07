// MODEL (rule): where a request photo lives inside the "request-photos" bucket.
// New requests save the path ("<request id>/0.jpg"). Requests from before A3 saved a full
// public URL; this turns it back into the path so those photos still open.
const MARKER = '/request-photos/';

export function photoPath(stored: string): string {
  const at = stored.indexOf(MARKER);
  if (at === -1) return stored; // already a path
  return decodeURIComponent(stored.slice(at + MARKER.length).split('?')[0]);
}
