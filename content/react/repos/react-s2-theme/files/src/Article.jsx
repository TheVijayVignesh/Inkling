import { readTime } from './articles';
import { logRender } from './debug';
import { usePreferences } from './PreferencesContext';

export default function Article({ id, title, minutes, tags }) {
  const { prefs } = usePreferences();
  logRender(`Article ${id}`);

  return (
    <article>
      <h3>{title}</h3>
      <p>{readTime(minutes, prefs.density)}</p>
      <ul>
        {tags.map((tag) => (
          <li key={tag}>{tag}</li>
        ))}
      </ul>
    </article>
  );
}
