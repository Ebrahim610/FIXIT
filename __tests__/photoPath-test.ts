import { photoPath } from '@/models/rules/photoPath';

describe('photoPath', () => {
  it('keeps a path as it is', () => {
    expect(photoPath('abc-123/0.jpg')).toBe('abc-123/0.jpg');
  });

  it('turns an old public URL back into the path', () => {
    expect(
      photoPath('https://fswoydtintjasvmanroo.supabase.co/storage/v1/object/public/request-photos/abc-123/1.jpg')
    ).toBe('abc-123/1.jpg');
  });

  it('drops the query part of a signed URL', () => {
    expect(
      photoPath('https://x.supabase.co/storage/v1/object/sign/request-photos/abc-123/2.jpg?token=secret')
    ).toBe('abc-123/2.jpg');
  });
});
