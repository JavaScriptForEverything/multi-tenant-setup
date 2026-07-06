// src/widgets/layouts/tenant.layout.tsx

import { Outlet, Link } from 'react-router-dom';
import { getTenantSlug } from '../../shared/utils/tenant'

export function TenantLayout() {
  const tenant = getTenantSlug();
  
  return (
    <div>
      <header style={{ background: '#16a34a', color: 'white', padding: '1rem' }}>
        <nav style={{ display: 'flex', gap: '2rem' }}>
          <Link to="/dashboard" style={{ color: 'white' }}>🏠 Store Dashboard</Link>
          <Link to="/products" style={{ color: 'white' }}>Products</Link>
          <Link to="/orders" style={{ color: 'white' }}>Orders</Link>
          <Link to="/settings" style={{ color: 'white' }}>Settings</Link>
        </nav>
        <div>🟢 {tenant}.nmart.com Admin</div>
      </header>
      <main style={{ padding: '2rem' }}>
        <Outlet context={{ tenant }} />
      </main>
    </div>
  );
}