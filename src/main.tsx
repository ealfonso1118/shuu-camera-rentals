import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { RentalProvider } from './context/RentalContext.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RentalProvider>
      <App />
    </RentalProvider>
  </StrictMode>,
);
