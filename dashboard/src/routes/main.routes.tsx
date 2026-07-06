// src/router/main.routes.tsx

import { Navigate } from 'react-router-dom'
import { MainLayout } from '../widgets/layouts/main.layout'
import { Dashboard, Products } from '../pages/main';

export const mainRoutes = [
	// {
	// 	path: '/login',
	// 	element: <LoginPage />,
	// },
	{
		path: '/',
		element: <MainLayout />,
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
]