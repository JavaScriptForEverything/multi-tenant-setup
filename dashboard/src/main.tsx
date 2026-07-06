// src/main.tsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
// import { getTenantSlug } from './shared/utils/tenant';

// // Debug - See what's happening
// console.log('🔍 VITE_BASE_URL:', import.meta.env.VITE_BASE_URL);
// console.log('🔍 Current URL:', window.location.href);
// console.log('🔍 Hostname:', window.location.hostname);
// console.log('🔍 Tenant Slug:', getTenantSlug());
// console.log('🔍 Is Tenant:', !!getTenantSlug());

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// import { StrictMode } from 'react'
// import { createRoot } from 'react-dom/client'
// import './index.css'
// import App from './App.tsx'

// createRoot(document.getElementById('root')!).render(
//   <StrictMode>
//     <App />
//   </StrictMode>,
// )

