// // src/pages/Login/login.tsx

// import { useState } from 'react';
// import { useForm } from 'react-hook-form';
// import { zodResolver } from '@hookform/resolvers/zod';
// import { z } from 'zod';
// import { useNavigate } from 'react-router-dom';
// import toast from 'react-hot-toast';
// import { getTenantSlug } from '../../shared/utils/tenant'
// import { api } from '../../shared/api/axios-client'

// const loginSchema = z.object({
//   email: z.string().email('Invalid email address'), // Fixed z.email typo
//   password: z.string().min(6, 'Password must be at least 6 characters'),
// });

// type LoginFormInputs = z.infer<typeof loginSchema>;

// export function Login() {
//   const navigate = useNavigate();
//   const [loading, setLoading] = useState(false);
//   const tenantSlug = getTenantSlug(); // ◄ Use your exact utility

//   const { register, handleSubmit, formState: { errors } } = useForm<LoginFormInputs>({
//     resolver: zodResolver(loginSchema),
//   });

//   const onSubmit = async (data: LoginFormInputs) => {
//     setLoading(true);
//     try {
//       // ◄ Using your interceptor-powered 'api' client wrapper
//       const response = await api.post('/users/login', data);

//       if (response.data.status === 'success') {
//         toast.success('Logged in successfully!');
//         navigate('/dashboard');
//       }
//     } catch (error: any) {
//       toast.error(error.response?.data?.message || 'Authentication failed');
//     } finally {
//       setLoading(false);
//     }
//   };

//   return (
//     <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4">
//       <div className="w-full max-w-md space-y-6 rounded-xl bg-white p-8 shadow-md">
//         <div className="text-center">
//           <h2 className="text-3xl font-bold tracking-tight text-slate-900">Admin Portal</h2>
//           {tenantSlug && (
//             <p className="mt-2 text-sm text-indigo-600 font-medium uppercase tracking-wider">
//               Store Manager: {tenantSlug}
//             </p>
//           )}
//         </div>
//         <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
//           <div>
//             <label className="block text-sm font-medium text-slate-700">Email Address</label>
//             <input type="email" {...register('email')} className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2" />
//             {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>}
//           </div>
//           <div>
//             <label className="block text-sm font-medium text-slate-700">Password</label>
//             <input type="password" {...register('password')} className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2" />
//             {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>}
//           </div>
//           <button type="submit" disabled={loading} className="w-full rounded-md bg-indigo-600 py-2 font-semibold text-white disabled:bg-indigo-400">
//             {loading ? 'Authenticating...' : 'Sign In'}
//           </button>
//         </form>
//       </div>
//     </div>
//   );
// }