// UNIT TEST: the bonus rules: the offline banner message, the distance to a job, and the Call link.
import { phoneCallUrl } from '@/models/rules/contact';
import { distanceKm, distanceLabel } from '@/models/rules/distance';
import { syncStatusMessage } from '@/models/rules/syncStatus';

describe('syncStatusMessage', () => {
  test('online with nothing waiting shows no banner', () => {
    expect(syncStatusMessage(true, 0)).toBeNull();
  });

  test('offline says the jobs come from the phone', () => {
    expect(syncStatusMessage(false, 0)).toBe('You are offline. Showing the jobs saved on this phone.');
  });

  test('offline counts the waiting changes, with the right plural', () => {
    expect(syncStatusMessage(false, 1)).toContain('1 change saved');
    expect(syncStatusMessage(false, 3)).toContain('3 changes saved');
  });

  test('back online but not sent yet still shows the count', () => {
    expect(syncStatusMessage(true, 2)).toBe('2 changes waiting to be sent.');
  });
});

describe('distanceLabel', () => {
  test('under 1 km is shown in metres', () => {
    expect(distanceLabel(0.4)).toBe('400 m away');
  });

  test('very close is not shown as 0 m', () => {
    expect(distanceLabel(0)).toBe('Less than 100 m away');
  });

  test('1 km and more is shown in km', () => {
    expect(distanceLabel(1)).toBe('1 km away');
    expect(distanceLabel(12.5)).toBe('12.5 km away');
  });

  test('works with distanceKm for two real places', () => {
    const nasrCity = { latitude: 30.0566, longitude: 31.3301 };
    const heliopolis = { latitude: 30.0911, longitude: 31.3226 };
    expect(distanceLabel(distanceKm(nasrCity, heliopolis))).toBe('3.9 km away');
  });
});

describe('phoneCallUrl', () => {
  test('an Egyptian mobile number becomes a tel: link', () => {
    expect(phoneCallUrl('01012345678')).toBe('tel:01012345678');
  });

  test('spaces and dashes are removed, + is kept', () => {
    expect(phoneCallUrl('010 1234-5678')).toBe('tel:01012345678');
    expect(phoneCallUrl('+201012345678')).toBe('tel:+201012345678');
  });

  test('no number or a broken number hides the Call button', () => {
    expect(phoneCallUrl(null)).toBeNull();
    expect(phoneCallUrl('')).toBeNull();
    expect(phoneCallUrl('call me')).toBeNull();
    expect(phoneCallUrl('123')).toBeNull();
  });
});
