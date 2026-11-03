import { createAccount } from './api';
import { hasErrors, validateAccount, validateProfile } from './validators';

/**
 * A form action for one step. It reads only the step's own fields, validates the values it now has, and hands them to
 * `onValid` when there is nothing to fix. The state it returns is what the step renders next.
 */
function stepAction(fields, validate, onValid) {
  return (previous, formData) => {
    const values = { ...previous.values };
    for (const field of fields) values[field] = formData.get(field) ?? '';
    const errors = validate(values);
    if (!hasErrors(errors)) onValid(values);
    return { values, errors };
  };
}

export const accountAction = (onValid) => stepAction(['email', 'password'], validateAccount, onValid);

export const profileAction = (onValid) => stepAction(['displayName', 'country', 'referral', 'terms'], validateProfile, onValid);

/** The last step: creates the account, or says why it could not. */
export const createAction = (values, onDone) => async () => {
  try {
    onDone(await createAccount(values));
    return { message: '' };
  } catch (error) {
    return { message: error.message };
  }
};
