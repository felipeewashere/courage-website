import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// VITE_BASE is "/<repo>/" on a GitHub project page, "/" on a custom domain.
export default defineConfig({
  base: process.env.VITE_BASE || '/',
  plugins: [react()],
})
