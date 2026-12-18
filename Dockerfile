# เว็บดาวน์โหลดแบบใส่รหัสผ่าน (internal server)
# ใช้งาน: docker compose up -d --build

# 1) build หน้าเว็บ
FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# 2) image ที่ใช้รันจริง: server ไม่ใช้ package เสริม จึงไม่ต้องมี node_modules
FROM node:22-slim
WORKDIR /app
# --chown: ไฟล์ในเครื่องอาจตั้งสิทธิ์ให้เจ้าของอ่านได้คนเดียว (600) ถ้าไม่ใส่ user node จะเปิดไฟล์ไม่ได้
COPY --chown=node:node package.json ./
COPY --chown=node:node server ./server
COPY --chown=node:node scripts ./scripts
# ข้อมูลแอปที่ใช้สร้าง storage/releases.json ครั้งแรก
COPY --chown=node:node public/apk/releases.json ./public/apk/releases.json
COPY --from=build --chown=node:node /app/dist ./dist
# APK และรหัสผ่านไม่อยู่ใน image แต่มาจากโฟลเดอร์ storage/ ที่ mount เข้ามา
RUN mkdir storage && chown node:node storage
USER node
EXPOSE 8080
CMD ["node", "server/index.mjs"]
