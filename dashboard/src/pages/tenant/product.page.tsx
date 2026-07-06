// src/pages/tenant/product.tsx

import { getTenantSlug } from '../../shared/utils/tenant'



export function Products() {
  const tenant = getTenantSlug();

  return <p><strong>{tenant}</strong> Products Management</p>;
}