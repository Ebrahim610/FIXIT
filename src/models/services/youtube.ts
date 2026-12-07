// MODEL (data source): YouTube Data API v3, called with fetch like the REST APIs in Lab 05.
// Finds short repair videos for the service the customer asked for.

const API_KEY = process.env.EXPO_PUBLIC_YOUTUBE_API_KEY;

export type RepairVideo = {
  id: string;
  title: string;
  channel: string;
  thumbnailUrl: string;
};

export const isYouTubeConfigured = Boolean(API_KEY);

// "Plumbing" → "Plumbing repair tips how to fix"
export function buildSearchQuery(service: string) {
  return `${service.trim()} repair tips how to fix`;
}

export async function searchRepairVideos(service: string, max = 3): Promise<RepairVideo[]> {
  if (!API_KEY) throw new Error('YouTube is not set up yet. Add the YouTube key to the .env file.');

  const url =
    'https://www.googleapis.com/youtube/v3/search' +
    `?part=snippet&type=video&safeSearch=strict&maxResults=${max}` +
    `&q=${encodeURIComponent(buildSearchQuery(service))}&key=${API_KEY}`;

  const res = await fetch(url);
  if (!res.ok) throw new Error('YouTube did not answer. Please try again later.'); // fetch does not throw on 4xx/5xx

  const data = await res.json();
  return (data.items ?? []).map((item: any) => ({
    id: item.id.videoId,
    title: item.snippet.title,
    channel: item.snippet.channelTitle,
    thumbnailUrl: item.snippet.thumbnails?.medium?.url ?? item.snippet.thumbnails?.default?.url,
  }));
}

// Opens the video in the YouTube app (or the website).
export function videoUrl(id: string) {
  return `https://www.youtube.com/watch?v=${id}`;
}

// Opens Google Maps searching for the address (no key needed).
export function mapsSearchUrl(address: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}
