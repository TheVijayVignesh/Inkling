import { useState } from 'react';
import StepIndicator from './StepIndicator';
import Welcome from './Welcome';
import { useDocumentTitle } from './useDocumentTitle';
import AccountStep from './steps/AccountStep';
import ProfileStep from './steps/ProfileStep';
import ReviewStep from './steps/ReviewStep';

const EMPTY = { email: '', password: '', displayName: '', country: '', referral: '', terms: '' };

export default function SignupWizard() {
  const [step, setStep] = useState(0);
  const [values, setValues] = useState(EMPTY);
  const [account, setAccount] = useState(null);
  useDocumentTitle(step, account !== null);

  if (account) {
    return <Welcome account={account} />;
  }

  const goTo = (next) => (stepValues) => {
    setValues(stepValues);
    setStep(next);
  };

  return (
    <section>
      <StepIndicator current={step} />
      {step === 0 && <AccountStep values={values} onValid={goTo(1)} />}
      {step === 1 && <ProfileStep values={values} onValid={goTo(2)} onBack={() => setStep(0)} />}
      {step === 2 && <ReviewStep values={values} onDone={setAccount} onBack={() => setStep(1)} />}
    </section>
  );
}
