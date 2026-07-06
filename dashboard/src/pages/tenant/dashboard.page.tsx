// src/pages/tenant/dashboard-page.tsx

import { getTenantSlug } from '../../shared/utils/tenant'


export function Dashboard() {
  const tenant = getTenantSlug();
  
  return (
    <div>
      <h1>Dashboard</h1>
        <p>Welcome to <strong>{tenant}</strong> store</p>
    </div>
  );
}