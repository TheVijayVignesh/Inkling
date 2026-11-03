import { useState } from 'react';

export default function Settings() {
  const [name, setName] = useState('Ana');
  const [saved, setSaved] = useState(name);

  function handleSubmit(event) {
    event.preventDefault();
    setSaved(name.trim());
    setName(name.trim());
  }

  return (
    <section>
      <h1>Settings</h1>
      <form onSubmit={handleSubmit}>
        <label>
          Display name <input value={name} onChange={(event) => setName(event.target.value)} />
        </label>
        <button type="submit" disabled={name.trim() === saved}>
          Save
        </button>
      </form>
      <p>Saved as {saved}.</p>
    </section>
  );
}
