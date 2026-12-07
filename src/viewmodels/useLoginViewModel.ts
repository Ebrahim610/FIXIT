// VIEWMODEL for the Login screen: form state, validation and the sign-in call.
// After a successful sign in, the root layout moves the user to their home screen.
import { useState } from 'react';
import { signIn } from '@/models/repositories/authRepository';
import { validateEmail, validatePassword } from '@/models/rules/validators';

type State = { kind: 'idle' } | { kind: 'loading' } | { kind: 'error'; message: string };
type Errors = { email?: string; password?: string };

export function useLoginViewModel() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [state, setState] = useState<State>({ kind: 'idle' });

  const changeEmail = (text: string) => {
    setEmail(text);
    setErrors((prev) => ({ ...prev, email: undefined }));
  };

  const changePassword = (text: string) => {
    setPassword(text);
    setErrors((prev) => ({ ...prev, password: undefined }));
  };

  const submit = async () => {
    const newErrors = { email: validateEmail(email), password: validatePassword(password) };
    setErrors(newErrors);
    if (newErrors.email || newErrors.password) return;

    setState({ kind: 'loading' });
    try {
      await signIn(email, password);
      setState({ kind: 'idle' });
    } catch (err: any) {
      setState({ kind: 'error', message: err.message });
    }
  };

  return { email, password, errors, state, changeEmail, changePassword, submit };
}
