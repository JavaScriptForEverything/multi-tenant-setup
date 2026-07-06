// src/widgets/layouts/main.layout.tsx

import { Outlet, Link } from 'react-router-dom';

export function MainLayout() {
  return (
    <div>
      <header style={{ background: '#2563eb', color: 'white', padding: '1rem' }}>
        <nav style={{ display: 'flex', gap: '2rem' }}>
          <Link to="/dashboard" style={{ color: 'white' }}>🏠 Main Dashboard</Link>
          <Link to="/products" style={{ color: 'white' }}>Products</Link>
          <Link to="/orders" style={{ color: 'white' }}>Orders</Link>
          <Link to="/settings" style={{ color: 'white' }}>Settings</Link>
        </nav>
        <div>🔵 nmart.com Admin</div>
      </header>
      <main style={{ padding: '2rem' }}>
        <Outlet />
      </main>
    </div>
  );
}