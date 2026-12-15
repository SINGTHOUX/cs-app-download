import { fileURLToPath, URL } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // GitHub Pages แบบ project site อยู่ที่ https://<user>.github.io/<repo>/
  // workflow จะตั้ง BASE_PATH=/<repo>/ ให้ตอน build ส่วนเครื่องเราใช้ '/' ตามปกติ
  base: process.env.BASE_PATH || '/',
  plugins: [react()],
  resolve: {
    alias: {
      // ใช้ '@/...' แทน path ยาว ๆ เช่น import Counter from '@/components/Counter'
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    open: true,
    host: true, // ให้มือถือในวง LAN เปิดผ่าน IP ของเครื่องได้ (ใช้กับ QR code)
  },
  preview: {
    host: true,
  },
})
