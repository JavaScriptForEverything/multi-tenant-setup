// src/router/index.tsx

import { createBrowserRouter } from 'react-router-dom'
import { getTenantSlug } from '../shared/utils/tenant';
import { mainRoutes } from './main.routes';
import { tenantRoutes } from './tenant.routes';

const isTenant = !!getTenantSlug();

export const router = createBrowserRouter(

  isTenant ? tenantRoutes : mainRoutes,
  {
    basename: '/admin',
  }
);