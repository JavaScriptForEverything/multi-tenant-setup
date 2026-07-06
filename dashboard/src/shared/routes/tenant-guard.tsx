// // src/shared/routes/tenant-guard.tsx

// import React from 'react';
// import { Outlet } from 'react-router-dom';
// import { getTenantSlug } from '../utils/tenant';

// export const TenantGuard: React.FC = () => {
//   const tenant = getTenantSlug();

//   // If someone tries to access a tenant-only admin route on the main domain website
//   if (!tenant) {
//     return (
//       <div style={{ padding: '2rem', textAlign: 'center' }}>
//         <h2>Invalid Context</h2>
//         <p>Please access this administration dashboard from your specific store sub-domain url.</p>
//       </div>
//     );
//   }

//   // Tenant is valid, pass along to the actual app layout views
//   return <Outlet context={{ tenant }} />;
// };