const STEPS = ['Account', 'Profile', 'Review'];

export default function StepIndicator({ current }) {
  return (
    <nav aria-label="Progress">
      <p>
        Step {current + 1} of {STEPS.length}
      </p>
      <ol>
        {STEPS.map((name, index) => (
          <li key={name} aria-current={index === current ? 'step' : undefined}>
            {name}
          </li>
        ))}
      </ol>
    </nav>
  );
}
