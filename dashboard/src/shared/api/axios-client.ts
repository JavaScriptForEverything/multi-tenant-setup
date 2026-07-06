// // src/shared/api/axios-client.ts

// import axios from 'axios';
// import { getTenantSlug } from '../utils/tenant';

// export const api = axios.create({
//   baseURL: '/api',
//   withCredentials: true, // Send cookies automatically
// });

// // Request Interceptor
// api.interceptors.request.use((config) => {
//   const tenant = getTenantSlug();

//   if (tenant) {
//     // ◄ CRITICAL: Backend will pick this up via resolveTenant(req)
//     config.headers['x-tenant-slug'] = tenant; 
//   }

//   return config;
// }, (error) => {
//   return Promise.reject(error);
// });