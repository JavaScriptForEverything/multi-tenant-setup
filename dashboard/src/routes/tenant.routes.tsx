// src/router/tenant.routes.tsx

import { Navigate } from 'react-router-dom'
import { TenantLayout } from '../widgets/layouts/tenant.layout'
import { Dashboard, Products } from '../pages/tenant';

export const tenantRoutes = [
	// {
	// 	path: '/login',
	// 	element: <LoginPage />,
	// },
	{
		path: '/',
		element: <TenantLayout />,
		children: [
			{
				index: true,
				element: <Dashboard />
			},
			{
				path: '/dashboard',
				element: <Dashboard />
			},
			{
				path: '/products',
				element: <Products />
			},
			{
				path: '*', 																// if nothing matches then immediately show home page, with replace route
				element: <Navigate to="/" replace />,
			}
		]
	},
];
