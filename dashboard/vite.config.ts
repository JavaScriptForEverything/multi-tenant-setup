// vite.config.ts

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path'

export default defineConfig({
  plugins: [react()],
  base: '/admin', 																				// Set the base path for your Vite app

	resolve: {
		alias: {
			'@': resolve(__dirname, './src'), 									// Set the alias for src directory
		},
		// extensions: ['.js', '.jsx', '.ts', '.tsx', '.json'],
	},
  server: {
		host: '0.0.0.0',
    port: 5173,
  	strictPort: true,
  	allowedHosts: ['localhost', 'nmart.com', '.nmart.com'],
    proxy: {
      "/api": {
        target: "http://localhost:5000",  								// Docker internal hostname
        // target: "http://backend-service:5000",  				// Docker internal hostname
        changeOrigin: true, 															// spoof origin for CORS compatibility
        secure: false, 																		// allow HTTP backend in dev
      	rewrite: (path) => path.replace(/^\/api/, '/api') // forward as-is
      },
		}
  },
	preview: {
    host: '0.0.0.0',
    port: 5173, 																					// Port for preview server
  	allowedHosts: ['nmart.com', '.nmart.com'],						// Add your custom host here
  },
})
