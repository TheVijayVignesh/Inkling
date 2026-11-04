import { useActionState } from 'react';
import { accountAction } from '../actions';
import Field from '../Field';
import SubmitButton from '../SubmitButton';

export default function AccountStep({ values, onValid }) {
  const [state, formAction] = useActionState(accountAction(onValid), { values, errors: {} });
  const { errors } = state;

  return (
    <form action={formAction} noValidate>
      <Field label="Email" error={errors.email}>
        {(props) => <input {...props} name="email" type="email" defaultValue={state.values.email} />}
      </Field>
      <Field label="Password" error={errors.password}>
        {(props) => <input {...props} name="password" type="password" defaultValue={state.values.password} />}
      </Field>
      <SubmitButton>Next</SubmitButton>
    </form>
  );
}
