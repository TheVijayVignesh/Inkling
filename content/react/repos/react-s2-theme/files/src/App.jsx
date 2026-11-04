import Article from './Article';
import { ARTICLES } from './articles';
import Footer from './Footer';
import Header from './Header';
import { PreferencesProvider } from './PreferencesContext';
import Sidebar from './Sidebar';

export default function App({ savedMs }) {
  return (
    <PreferencesProvider savedMs={savedMs}>
      <Header />
      <main>
        <Sidebar />
        {ARTICLES.map((article) => (
          <Article key={article.id} {...article} />
        ))}
      </main>
      <Footer />
    </PreferencesProvider>
  );
}
