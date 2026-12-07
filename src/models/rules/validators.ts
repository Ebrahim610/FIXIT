// Each validator returns an error message, or undefined when the value is fine.

export function validateRequired(value: string, fieldName: string) {
  if (!value.trim()) return `${fieldName} is required.`;
  return undefined;
}

export function validateEmail(value: string) {
  const required = validateRequired(value, 'Email');
  if (required) return required;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) return 'Enter a valid email address.';
  return undefined;
}

export function validatePassword(value: string) {
  if (!value) return 'Password is required.';
  if (value.length < 6) return 'Password must be at least 6 characters.';
  return undefined;
}

export function validatePhone(value: string) {
  const required = validateRequired(value, 'Phone number');
  if (required) return required;
  if (!/^01[0-25]\d{8}$/.test(value.trim())) return 'Enter an Egyptian mobile number, e.g. 01012345678.';
  return undefined;
}

export function validateDescription(value: string) {
  const required = validateRequired(value, 'Description');
  if (required) return required;
  if (value.trim().length < 10) return 'Please write at least 10 characters.';
  return undefined;
}

export const MAX_PHOTOS = 4;

export type NewRequestForm = {
  service: string;
  description: string;
  address: string;
  date: string;
  time: string;
};

export type FormErrors = Record<string, string | undefined>;

// New Request form: one message per field, undefined when the field is fine.
export function validateNewRequest(form: NewRequestForm, photoCount: number): FormErrors {
  return {
    service: form.service ? undefined : 'Choose a service.',
    description: validateDescription(form.description),
    address: validateRequired(form.address, 'Address'),
    date: form.date ? undefined : 'Choose a date.',
    time: form.time ? undefined : 'Choose a time slot.',
    photos: photoCount > MAX_PHOTOS ? `You can add up to ${MAX_PHOTOS} photos.` : undefined,
  };
}

// Report a problem form (Request Details).
export function validateReport(reason: string, details: string): FormErrors {
  return {
    reason: reason ? undefined : 'Choose a reason.',
    details: validateDescription(details),
  };
}

export function hasErrors(errors: FormErrors) {
  return Object.values(errors).some((message) => message);
}

export function validatePositiveNumber(value: string, fieldName: string) {
  const required = validateRequired(value, fieldName);
  if (required) return required;
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return `${fieldName} must be a number greater than 0.`;
  return undefined;
}

export const MAX_REVIEW_LENGTH = 500;

// Review form: a star rating is required. A low rating needs a comment, so the technician
// knows what went wrong.
export function validateReview(rating: number, comment: string): FormErrors {
  const text = comment.trim();
  let commentError: string | undefined;
  if (text.length > MAX_REVIEW_LENGTH) commentError = `Please keep it under ${MAX_REVIEW_LENGTH} characters.`;
  else if (rating > 0 && rating <= 2 && text.length < 10) commentError = 'Please tell the technician what went wrong (at least 10 characters).';
  return {
    rating: rating >= 1 && rating <= 5 ? undefined : 'Please choose a star rating.',
    comment: commentError,
  };
}

// Technician's reply to a review.
export function validateReply(reply: string) {
  const required = validateRequired(reply, 'Reply');
  if (required) return required;
  if (reply.trim().length > MAX_REVIEW_LENGTH) return `Please keep it under ${MAX_REVIEW_LENGTH} characters.`;
  return undefined;
}

export const MAX_ESTIMATE_HOURS = 24;

// Send an estimate form (Job Details): a price and the hours of one visit.
export function validateEstimate(price: string, hours: string): FormErrors {
  const hoursError = validatePositiveNumber(hours, 'Hours');
  return {
    price: validatePositiveNumber(price, 'Price'),
    hours: hoursError ?? (Number(hours) > MAX_ESTIMATE_HOURS ? `One visit can be at most ${MAX_ESTIMATE_HOURS} hours.` : undefined),
  };
}
