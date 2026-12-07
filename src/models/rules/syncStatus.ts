// MODEL (rule): the message that tells the technician what happened to their offline changes. Pure, so it is unit tested.

const changes = (n: number) => (n === 1 ? '1 change' : `${n} changes`);

// null = online and nothing waits, so the screen shows no banner.
export function syncStatusMessage(online: boolean, waiting: number): string | null {
  if (!online && waiting === 0) return 'You are offline. Showing the jobs saved on this phone.';
  if (!online) return `You are offline. ${changes(waiting)} saved on this phone will be sent when you are back online.`;
  if (waiting > 0) return `${changes(waiting)} waiting to be sent.`;
  return null;
}
