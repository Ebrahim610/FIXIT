// MODEL (rule): the link that opens the phone's dialler (inter-app communication). Pure, so it is unit tested.

// "tel:01012345678", or null when there is no usable number (then the screen hides the Call button).
export function phoneCallUrl(phone: string | null): string | null {
  if (!phone) return null;
  const number = phone.replace(/[\s-]/g, '');
  return /^\+?[0-9]{8,15}$/.test(number) ? `tel:${number}` : null;
}
