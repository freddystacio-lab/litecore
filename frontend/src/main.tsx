import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from './App';
import { AuthProvider } from './auth/AuthContext';
import { ApplicationErrorBoundary } from './components/ApplicationErrorBoundary';
import { UnsavedChangesProvider } from './components/UnsavedChangesProvider';
import './styles.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 30_000,
    },
  },
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ApplicationErrorBoundary>
        <BrowserRouter>
          <AuthProvider>
            <UnsavedChangesProvider>
              <App />
            </UnsavedChangesProvider>
          </AuthProvider>
        </BrowserRouter>
      </ApplicationErrorBoundary>
    </QueryClientProvider>
  </StrictMode>,
);
