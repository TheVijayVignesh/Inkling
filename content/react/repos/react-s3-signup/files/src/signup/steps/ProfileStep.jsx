import { useActionState } from 'react';
import { profileAction } from '../actions';
import Field from '../Field';
import SubmitButton from '../SubmitButton';
import TermsSummary from '../TermsSummary';
import { COUNTRIES } from '../validators';

export default function ProfileStep({ values, onValid, onBack }) {
  const [state, formAction] = useActionState(profileAction(onValid), { values, errors: {} });
  const { errors } = state;

  return (
    <form action={formAction} noValidate>
      <Field label="Display name" error={errors.displayName}>
        {(props) => <input {...props} name="displayName" />}
      </Field>
      <fieldset>
        <legend>Country</legend>
        {COUNTRIES.map((country) => (
          <label key={country}>
            <input type="radio" name="country" value={country} defaultChecked={state.values.country === country} />
            {country}
          </label>
        ))}
        {errors.country && <p role="alert">{errors.country}</p>}
      </fieldset>
      <Field label="Referral code (optional)" error={errors.referral}>
        {(props) => <input {...props} name="referral" defaultValue={state.values.referral} />}
      </Field>
      <Field label="I accept the terms" error={errors.terms}>
        {(props) => <input {...props} name="terms" type="checkbox" defaultChecked={state.values.terms === 'on'} />}
      </Field>
      <TermsSummary />
      <button type="button" onClick={onBack}>
        Back
      </button>
      <SubmitButton>Next</SubmitButton>
    </form>
  );
}
