import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AppProvider } from './app/AppProvider';
import { AuthProvider } from './app/AuthProvider';
import { CatalogProvider } from './app/CatalogProvider';
import { EngagementProvider } from './app/EngagementProvider';
import App from './App';
import './styles/index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProvider>
      <AuthProvider>
        <CatalogProvider>
          <EngagementProvider>
            <App />
          </EngagementProvider>
        </CatalogProvider>
      </AuthProvider>
    </AppProvider>
  </StrictMode>,
);
