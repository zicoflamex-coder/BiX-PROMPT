import { HashRouter, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import Explore from './pages/Explore';
import Home from './pages/Home';
import NotFound from './pages/NotFound';
import PromptDetail from './pages/PromptDetail';

// HashRouter keeps refresh and direct links working on GitHub Pages without server rewrites.
export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="explore" element={<Explore />} />
          <Route path="prompt/:id" element={<PromptDetail />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
