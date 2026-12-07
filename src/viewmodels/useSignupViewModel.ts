// VIEWMODEL for the Sign up screen: form state, validation and the sign-up call.
import { useState } from 'react';
import { SignUpInput } from '@/models/entities/Profile';
import { signUp } from '@/models/repositories/authRepository';
import { validateEmail, validatePassword, validatePhone, validateRequired } from '@/models/rules/validators';

type State = { kind: 'idle' } | { kind: 'loading' } | { kind: 'error'; message: string };
type Field = 'fullName' | 'email' | 'phone' | 'password' | 'confirm';
type Errors = Partial<Record<Field, string>>;

export type AccountType = 'Customer' | 'Technician';

export function useSignupViewModel() {
  const [form, setForm] = useState<Record<Field, string>>({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirm: '',
  });
  const [accountType, setAccountType] = useState<AccountType>('Customer');
  const [errors, setErrors] = useState<Errors>({});
  const [state, setState] = useState<State>({ kind: 'idle' });

  // update one field and clear its error
  const change = (field: Field) => (text: string) => {
    setForm((prev) => ({ ...prev, [field]: text }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const submit = async () => {
    const newErrors: Errors = {
      fullName: validateRequired(form.fullName, 'Full name'),
      email: validateEmail(form.email),
      phone: validatePhone(form.phone),
      password: validatePassword(form.password),
      confirm: form.confirm !== form.password ? 'Passwords do not match.' : undefined,
    };
    setErrors(newErrors);
    if (Object.values(newErrors).some((e) => e)) return;

    const input: SignUpInput = {
      fullName: form.fullName,
      email: form.email,
      phone: form.phone,
      password: form.password,
      role: accountType === 'Technician' ? 'technician' : 'customer',
    };

    setState({ kind: 'loading' });
    try {
      await signUp(input);
      setState({ kind: 'idle' });
    } catch (err: any) {
      setState({ kind: 'error', message: err.message });
    }
  };

  return {
    form,
    accountType,
    setAccountType: (value: string) => setAccountType(value as AccountType),
    errors,
    state,
    change,
    submit,
  };
}
