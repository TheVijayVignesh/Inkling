import { useActionState } from 'react';
import { createAction } from '../actions';
import ReviewList from '../ReviewList';
import SubmitButton from '../SubmitButton';

export default function ReviewStep({ values, onDone, onBack }) {
  const [state, formAction] = useActionState(createAction(values, onDone), { message: '' });

  return (
    <form action={formAction}>
      <ReviewList values={values} />
      {state.message && <p role="alert">{state.message}</p>}
      <button type="button" onClick={onBack}>
        Back
      </button>
      <SubmitButton>Create account</SubmitButton>
    </form>
  );
}
