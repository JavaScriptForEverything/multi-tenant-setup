// src/App.tsx

import { RouterProvider } from 'react-router-dom';
// import { router } from './routes/route'
import { router } from './routes'

export function App() {
  return <RouterProvider router={router} />;
}

// import { BrowserRouter, Routes, Route } from 'react-router-dom';
// import { TenantGuard } from './shared/routes/tenant-guard';
// import { DashboardPage } from './pages/dashboard/dashboard.page'
// import { Login } from './pages/login/login.page';

// export function App() {
//   return (
//     <BrowserRouter basename="/admin">
//       <Routes>
//         {/* Public Admin Routes */}
//         <Route path="/login" element={<Login />} />

//         {/* Protected Multi-Tenant Routing Layer */}
//         <Route element={<TenantGuard />}>
//           <Route path="/" element={<DashboardPage />} />
//           <Route path="/products" element={<div>Products Management</div>} />
//         </Route>
//       </Routes>
//     </BrowserRouter>
//   );
// }
