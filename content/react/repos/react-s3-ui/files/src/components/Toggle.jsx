import { useControllable } from '../hooks/useControllable';

/** An on/off switch. Pass `checked` and `onChange` to control it, or `defaultChecked` to let it keep its own state. */
export default function Toggle({ label, checked, defaultChecked = false, onChange, disabled = false }) {
  const [on, setOn] = useControllable({ value: checked, defaultValue: defaultChecked, onChange });

  return (
    <button type="button" role="switch" aria-checked={on} disabled={disabled} onClick={() => setOn(!on)}>
      {label}
    </button>
  );
}
