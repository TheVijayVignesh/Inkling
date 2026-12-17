// Inkling's own driver, not upstream code. An app keeps its toasts behind one small helper, `showDraftToast`, which
// forwards an optional id to the library (callers that have no id of their own leave it out). The toast has its own
// Cancel button that dismisses it. Click "Save draft", then the toast's Cancel: the toast should disappear.
import React from 'react';
import { Toaster, toast } from './src/index';

function showDraftToast(options = {}) {
  return toast.custom(
    (id) => (
      <div className="draft-toast">
        <span>Draft saved.</span>
        <button id="cancel" onClick={() => toast.dismiss(id)}>
          Cancel
        </button>
      </div>
    ),
    // `id: options.id` is undefined when the caller passes no id; Infinity keeps the toast up until it is dismissed.
    { id: options.id, duration: Infinity },
  );
}

export default function App() {
  return (
    <main>
      <button id="save" onClick={() => showDraftToast()}>
        Save draft
      </button>
      <Toaster />
    </main>
  );
}
