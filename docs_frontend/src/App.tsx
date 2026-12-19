import { HashRouter, Routes, Route } from 'react-router';
import { Layout } from './Layout';
import { ContentPage } from './components/ContentPage';
import { HomePage } from './components/HomePage';
import { ApiPlayground } from './components/ApiPlayground';
import { NotFoundPage } from './components/NotFoundPage';

export default function App() {
  return (
    <HashRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/installation" element={<ContentPage slug="installation" />} />
          <Route path="/getting-started" element={<ContentPage slug="getting-started" />} />
          <Route path="/architecture" element={<ContentPage slug="architecture" />} />
          <Route path="/contributing" element={<ContentPage slug="contributing" />} />
          <Route path="/changelog" element={<ContentPage slug="changelog" />} />
          <Route path="/faq" element={<ContentPage slug="faq" />} />
          <Route path="/playground" element={<ApiPlayground />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Layout>
    </HashRouter>
  );
}
