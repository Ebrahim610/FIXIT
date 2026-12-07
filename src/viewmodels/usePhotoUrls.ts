// VIEWMODEL: turns the saved photo paths of a request into signed links the screen can show.
// The bucket is private (A3), so every link is signed for one hour and only for the
// customer and technician of that request.
import { useEffect, useState } from 'react';
import { signPhotoUrls } from '@/models/repositories/requestsRepository';

export function usePhotoUrls(stored: string[]) {
  const [uris, setUris] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const key = stored.join('|');

  useEffect(() => {
    let active = true;
    if (stored.length === 0) {
      setUris([]);
      return;
    }
    setError(null);
    signPhotoUrls(stored)
      .then((signed) => active && setUris(signed))
      .catch((err: any) => {
        console.warn('Could not open the photos:', err?.message);
        if (active) setError('Could not load the photos. Check your internet connection.');
      });
    return () => {
      active = false;
    };
    // the key changes only when the list of photos changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return { uris, error, loading: stored.length > 0 && uris.length === 0 && !error };
}
