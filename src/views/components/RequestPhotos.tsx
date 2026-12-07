// VIEW: the photos of a request, from the private bucket through signed links.
import { Text } from 'react-native';
import PhotoGrid from '@/views/components/PhotoGrid';
import { usePhotoUrls } from '@/viewmodels/usePhotoUrls';

export default function RequestPhotos({ stored }: { stored: string[] }) {
  const photos = usePhotoUrls(stored);
  if (photos.error) return <Text className="text-sm text-ink-muted">{photos.error}</Text>;
  if (photos.loading) return <PhotoGrid count={stored.length} />;
  return <PhotoGrid uris={photos.uris} />;
}
