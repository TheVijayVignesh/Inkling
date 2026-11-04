import { useEffect } from 'react';

const TITLES = ['Create your account', 'Tell us about you', 'Check and confirm'];

/** Keeps the browser tab title in step with the form. */
export function useDocumentTitle(step, done) {
  useEffect(() => {
    document.title = done ? 'Welcome' : TITLES[step];
  }, [step, done]);
}
