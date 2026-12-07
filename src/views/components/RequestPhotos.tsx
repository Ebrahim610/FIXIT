// VIEW: the photos of a request, from the private bucket through signed links.
// Tap a photo to see it full screen.
import { useState } from 'react';
import { Text } from 'react-native';
import PhotoGrid from '@/views/components/PhotoGrid';
import PhotoViewer from '@/views/components/PhotoViewer';
import { usePhotoUrls } from '@/viewmodels/usePhotoUrls';

export default function RequestPhotos({ stored }: { stored: string[] }) {
  const photos = usePhotoUrls(stored);
  const [openAt, setOpenAt] = useState<number | null>(null);

  if (photos.error) return <Text className="text-sm text-ink-muted">{photos.error}</Text>;
  if (photos.loading) return <PhotoGrid count={stored.length} />;
  return (
    <>
      <PhotoGrid uris={photos.uris} onOpen={setOpenAt} />
      <Text className="text-xs text-ink-muted">Tap a photo to see it full size.</Text>
      <PhotoViewer uris={photos.uris} startIndex={openAt} onClose={() => setOpenAt(null)} />
    </>
  );
}
