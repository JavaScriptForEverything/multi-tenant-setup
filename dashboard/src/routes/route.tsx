// // src/routes/route.tsx

// import { createBrowserRouter, Navigate } from 'react-router-dom';
// import { getTenantSlug } from '../shared/utils/tenant';
// import { TenantLayout } from '../widgets/layouts/tenant.layout'
// import { MainLayout } from '../widgets/layouts/main.layout'
// import { Dashboard } from '../pages/main/dashboard.page'
// import { Products } from '../pages/main/product.page'


// function LoginPage() {
//   const tenant = getTenantSlug();
//   return (
//     <div style={{ padding: '2rem' }}>
//       <h1>Login Page</h1>
//       {tenant ? (
//         <p>🔸 Tenant Login: {tenant}</p>
//       ) : (
//         <p>🔹 Main Platform Login</p>
//       )}
//     </div>
//   );
// }

// // Determine if tenant exists
// const isTenant = !!getTenantSlug();

// const Layout = isTenant ? TenantLayout : MainLayout;



// /* NB. it dosen't mattar, i have to render component on every route based on isTenant conditionally, this check can be on 2 place

// 		1. in side route 		

// 				element: isTenant ? <TenantDashboard /> : <MainDashboard />


// 		2. in side component

// 				element: <Dashboard /> 

// 				const Dashboard = () => {
// 					return isTenant ? <TenantDashboard /> : <MainDashboard />
// 				}

// 		So which one we choose ?
// 			- We will choose 'in side route' and create an higher order component so that same check atleast not repeated, just pass 2 Component as props

// 			but if any component has common just little changes then we have to use 'inside component' method to not to repead same code, again


// 		There is multiple ways to solve this problem:
// 			- I choose 'SOLUTION 5: Build-Time Split (MOST ELEGANT)' means seperate roues for both endpoints
// */

// export const router = createBrowserRouter([
// 	{
// 		path: '/login',
// 		element: <LoginPage />,
// 	},
// 	{
// 		path: '/',
// 		element: <Layout />,
// 		children: [
// 			{
// 				index: true,
// 				element: <Dashboard />
// 			},
// 			{
// 				path: '/dashboard',
// 				element: <Dashboard />
// 			},
// 			{
// 				path: '/products',
// 				element: <Products />
// 			},
// 			{
// 				path: '*', 																// if nothing matches then immediately show home page, with replace route
// 				element: <Navigate to="/" replace />,
// 			}
// 		]
// 	},
// ], {
// 	basename: '/admin',  // Matches Vite base
// });
