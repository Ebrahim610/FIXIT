// UNIT TEST 1: the New Request form validation (Model rule, no screen needed).
import { hasErrors, NewRequestForm, validateNewRequest } from '../src/models/rules/validators';

const validForm: NewRequestForm = {
  service: 'Plumbing',
  description: 'Kitchen sink pipe is leaking.',
  address: '12 Abbas El Akkad St, Nasr City',
  date: 'Tomorrow',
  time: '10:00 AM',
};

describe('validateNewRequest', () => {
  test('a complete form has no errors', () => {
    const errors = validateNewRequest(validForm, 2);
    expect(hasErrors(errors)).toBe(false);
  });

  test('an empty form gives one message for each required field', () => {
    const errors = validateNewRequest({ service: '', description: '', address: '', date: '', time: '' }, 0);
    expect(errors).toEqual({
      service: 'Choose a service.',
      description: 'Description is required.',
      address: 'Address is required.',
      date: 'Choose a date.',
      time: 'Choose a time slot.',
      photos: undefined,
    });
  });

  test('a description shorter than 10 characters is an error', () => {
    const errors = validateNewRequest({ ...validForm, description: 'leak' }, 0);
    expect(errors.description).toBe('Please write at least 10 characters.');
  });

  test('spaces only count as empty', () => {
    const errors = validateNewRequest({ ...validForm, address: '    ' }, 0);
    expect(errors.address).toBe('Address is required.');
  });

  test('more than 4 photos is an error', () => {
    expect(validateNewRequest(validForm, 4).photos).toBeUndefined();
    expect(validateNewRequest(validForm, 5).photos).toBe('You can add up to 4 photos.');
  });
});
