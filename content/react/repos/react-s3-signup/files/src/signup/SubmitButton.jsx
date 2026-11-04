import { useFormStatus } from 'react-dom';

/** Must be rendered inside the form it belongs to: useFormStatus reads the nearest parent form. */
export default function SubmitButton({ children }) {
  const { pending } = useFormStatus();

  return (
    <button type="submit" disabled={pending}>
      {pending ? 'Working…' : children}
    </button>
  );
}
