import { HashRouter, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import Account from './pages/Account';
import Creator from './pages/Creator';
import Explore from './pages/Explore';
import Forgot from './pages/Forgot';
import Home from './pages/Home';
import Login from './pages/Login';
import NotFound from './pages/NotFound';
import PromptDetail from './pages/PromptDetail';
import Register from './pages/Register';
import ResetPassword from './pages/ResetPassword';

// HashRouter keeps refresh and direct links working on GitHub Pages without server rewrites.
export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="explore" element={<Explore />} />
          <Route path="prompt/:id" element={<PromptDetail />} />
          <Route path="login" element={<Login />} />
          <Route path="register" element={<Register />} />
          <Route path="forgot" element={<Forgot />} />
          <Route path="reset-password" element={<ResetPassword />} />
          <Route path="account" element={<Account />} />
          <Route path="u/:username" element={<Creator />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
