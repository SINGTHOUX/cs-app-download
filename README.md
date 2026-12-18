# CS App: หน้าดาวน์โหลด APK

หน้าเว็บสำหรับแจกไฟล์ APK ของแอป CS (Production และ UAT) ให้ทีมกดโหลดไปติดตั้งบนมือถือ Android
สร้างด้วย React + [Vite](https://vite.dev/) หน้าเว็บอยู่บน **GitHub Pages** และไฟล์ APK อยู่บน **GitHub Releases** (ฟรีทั้งคู่)

```
พนักงาน → https://<user>.github.io/<repo>/  →  กด Download APK  →  โหลดจาก GitHub Releases ทันที
```

> ⚠️ GitHub Pages แบบฟรีต้องใช้ repository แบบ **Public**
> ใครที่ได้ลิงก์ก็เปิดหน้าเว็บและโหลด APK ได้ และโค้ดใน repo นี้ทุกคนเห็นได้
> ห้ามใส่รหัสผ่าน, API key หรือข้อมูลลับใด ๆ ไว้ใน repo นี้
> หน้าเว็บตั้ง `noindex` ไว้แล้ว เพื่อไม่ให้ Google เก็บไปแสดงในผลค้นหา

---

## ตั้งค่า GitHub (ทำครั้งเดียว)

### 1. ติดตั้งเครื่องมือ

```bash
brew install gh        # GitHub CLI
gh auth login          # เลือก GitHub.com → HTTPS → Login with a web browser
```

### 2. สร้าง repository และ push โค้ดขึ้นไป

ในโฟลเดอร์ `app_hosting`:

```bash
git init -b main
git add .
git commit -m "CS App download page"
gh repo create cs-app-download --public --source . --push
```

เปลี่ยนชื่อ `cs-app-download` ได้ตามต้องการ (จะเป็นส่วนหนึ่งของ URL)

### 3. เปิด GitHub Pages

1. เปิด repo บน github.com → **Settings** → **Pages**
2. ที่ **Build and deployment → Source** เลือก **GitHub Actions**
3. ไปที่แท็บ **Actions** → เลือก **Deploy to GitHub Pages** → กด **Run workflow**
4. รอประมาณ 1 นาที เว็บจะอยู่ที่ `https://<ชื่อ user>.github.io/cs-app-download/`

หลังจากนี้ ทุกครั้งที่ push เข้า `main` หน้าเว็บจะ build และอัปเดตเองอัตโนมัติ (ดูไฟล์ `.github/workflows/deploy.yml`)

---

## เพิ่ม APK เวอร์ชันใหม่

```bash
# เวอร์ชันทดสอบ
npm run release -- path/to/app-uat.apk --channel uat --version 1.2.0-rc1 --notes "ทดสอบฟีเจอร์ A"

# เวอร์ชันใช้งานจริง
npm run release -- path/to/app-release.apk --channel production --version 1.2.0 \
  --notes "แก้ปัญหาแชตโหลดช้า" --notes "เพิ่มเทมเพลตข้อความ"

# notes หลายข้อ เขียนไว้ในไฟล์
npm run release -- path/to/app-release.apk --channel production --version 1.2.0 --notes-file notes.txt
```

ตัวอย่าง `notes.txt` (บรรทัดว่างและเครื่องหมาย `-` `•` ข้างหน้าจะถูกตัดออกให้):

```
- Attach photos from the camera in chat
- Faster case list
- Fixed notifications not showing when the app is closed
```

คำสั่งนี้จะ
1. สร้าง GitHub Release ชื่อ `production-v1.2.0` หรือ `uat-v1.2.0-rc1` แล้วอัปโหลด APK เข้าไป (UAT จะติดป้าย Pre-release)
2. คำนวณขนาดไฟล์และ SHA-256
3. ใส่เวอร์ชันนี้ไว้บนสุดของช่องนั้นใน `public/apk/releases.json`
4. commit + push `releases.json` → หน้าเว็บอัปเดตเองในประมาณ 1 นาที

ข้อควรรู้
- ต้องใส่ `--channel` ทุกครั้ง (`production` หรือย่อว่า `prod`, `uat`) กันการปล่อยไฟล์ผิดช่อง
- `--version` ใช้ได้เฉพาะตัวอักษร ตัวเลข `.` `-` `+` `_` เช่น `1.2.0`, `1.2.0-rc1`
- มีหลายข้อใน "What's new" ใส่ `--notes` ซ้ำได้ หรือเขียนในไฟล์แล้วใช้ `--notes-file notes.txt` (1 บรรทัด = 1 ข้อ)
- ใส่ `--date 2026-12-01` ถ้าต้องการกำหนดวันที่เอง (ไม่ใส่ = วันนี้)
- ใส่ `--no-push` ถ้าอยาก commit / push เอง
- ไฟล์ APK แต่ละไฟล์ต้องเล็กกว่า 2 GB (ข้อจำกัดของ GitHub Releases)
- ไฟล์ APK **ไม่ได้อยู่ใน git** (ตั้งใน `.gitignore` แล้ว) อยู่บน GitHub Releases อย่างเดียว

### ลงทั้ง UAT และ Production ในมือถือเครื่องเดียว
ถ้าสองเวอร์ชันใช้ applicationId เดียวกัน การลง UAT จะทับ Production (หรือติดตั้งไม่ได้ถ้า sign คนละ key)
ให้ตั้ง `applicationIdSuffix ".uat"` ใน build type หรือ flavor ของ UAT ใน `build.gradle`

---

## iPhone (TestFlight / App Store)

iPhone ติดตั้งไฟล์จากเว็บโดยตรงไม่ได้ หน้าเว็บจึงใช้ปุ่มที่ลิงก์ไป **TestFlight public link** (ไม่ต้องกรอกอีเมล)

```bash
npm run ios -- --channel uat --url https://testflight.apple.com/join/AbCd1234 --version "1.0.6 (41)"
npm run ios -- --channel production --url https://testflight.apple.com/join/XyZ98765 --version "1.0.6 (41)"
npm run ios -- --channel uat --remove      # เอาปุ่ม iPhone ของช่องนี้ออก
```

- เปิดจาก iPhone: เห็นปุ่ม "Install on iPhone" และขั้นตอนติดตั้งแบบ iPhone แทนปุ่มดาวน์โหลด APK
- เปิดจากคอม: มีปุ่ม iPhone เป็นปุ่มรอง และป้าย QR มีปุ่มสลับ Android / iPhone
- `--version` ไม่บังคับ (เลขเวอร์ชันที่แสดงบน iPhone) ถ้า build iPhone ใหม่ให้รันคำสั่งเดิมด้วยเลขใหม่ ลิงก์ TestFlight ไม่เปลี่ยน
- รับลิงก์ App Store (`https://apps.apple.com/...`) ได้ด้วย หน้าเว็บจะเปลี่ยนข้อความและขั้นตอนเป็นแบบ App Store ให้เอง
- build บน TestFlight หมดอายุ 90 วัน ต้องอัปโหลด build ใหม่ก่อนครบ

วิธีสร้าง public link: App Store Connect → แอป → TestFlight → (+) External Testing สร้างกลุ่ม → Add Builds → Submit Review →
หลังผ่านรีวิว กด Create Public Link → Open to Anyone → Confirm แล้ว copy ลิงก์

### Production แบบไม่หมดอายุ: App Store unlisted

แอปขึ้น App Store แต่ค้นหาไม่เจอ เปิดได้จากลิงก์ตรงเท่านั้น ไม่หมดอายุ ไม่ต้องลง TestFlight อัปเดตผ่าน App Store เหมือนแอปทั่วไป

1. App Store Connect → สร้าง version ใหม่ → ตั้ง Release เป็น **Manually release** (กันแอปขึ้นแบบ public ก่อนได้อนุมัติ)
2. ใน **App Review Information** ใส่บัญชีทดสอบให้ Apple ล็อกอินได้ และเขียนใน Review Notes ว่า
   "This app is for Lao Bullion Bank customer service staff only. We are requesting unlisted app distribution."
3. Submit for Review
4. เจ้าของบัญชี Apple Developer (Account Holder) ส่งคำขอที่ https://developer.apple.com/contact/request/unlisted-app/
5. ได้อนุมัติแล้ว Distribution Method จะเป็น Unlisted → กด Release → copy ลิงก์ `https://apps.apple.com/...`
6. `npm run ios -- --channel production --url https://apps.apple.com/app/... --version "1.0.6"`

ข้อจำกัด: ทุกเวอร์ชันต้องผ่าน App Review (ปกติ 1–3 วัน) และ Apple ไม่รับแอปที่เป็น beta จึงใช้กับ UAT ไม่ได้ UAT ใช้ TestFlight ต่อ

## Internal server: ใส่รหัสผ่านก่อนโหลด

ใช้แทน GitHub Pages เมื่ออยากให้โหลดได้เฉพาะคนที่มีรหัส

```
Android: กด Download → ใส่รหัสผ่าน → ถูก: เริ่มโหลด APK / ผิด: โหลดไม่ได้
iPhone:  กด Install on iPhone → ใส่รหัสผ่าน → ถูก: เปิด TestFlight ทันที / ผิด: ไม่ได้ลิงก์
```

APK, รายการเวอร์ชัน และรหัสผ่านอยู่ในโฟลเดอร์ `storage/` บน server (ไม่ขึ้น git) จึงไม่หายตอนอัปเดตโค้ดเว็บ
ให้สำรองข้อมูลโฟลเดอร์นี้ไว้ด้วย

### ทดสอบในเครื่องด้วย Docker (ยังไม่มี server)

ต้องเปิด Docker Desktop ไว้ก่อน

```bash
docker compose up -d --build     # http://localhost:8080
docker compose logs -f           # ดูว่าใครโหลด หรือใส่รหัสผิด
docker compose down              # ปิด (APK และรหัสผ่านใน storage/ ยังอยู่)
```

- เพิ่ม APK / สร้างรหัส: รัน `npm run manage` ในเครื่องตามปกติ เลือก server เป็น "On this computer" มีผลทันที ไม่ต้อง restart
- เปิดจากมือถือใน Wi-Fi เดียวกัน: `http://<IP ของเครื่อง>:8080` (ดู IP บน Mac: `ipconfig getifaddr en0`)
- เปลี่ยนพอร์ต: `PORT=9000 docker compose up -d`
- แก้โค้ดเว็บแล้วต้องรัน `docker compose up -d --build` ใหม่
- ใน Docker Desktop server อาจเห็นทุกเครื่องเป็น IP เดียวกัน ถ้ามีคนใส่รหัสผิดครบ 10 ครั้ง ทุกคนจะต้องรอ (`docker compose restart` เพื่อเริ่มนับใหม่)

เมื่อมี server แล้วใช้ไฟล์ชุดเดียวกันได้เลย บน Linux ให้ container ใช้ user เดียวกับเจ้าของโฟลเดอร์ `storage/`:

```bash
mkdir -p storage
APP_USER="$(id -u):$(id -g)" docker compose up -d --build
```

### ติดตั้งบน server แบบไม่ใช้ Docker (ต้องมี Node.js 22.12 ขึ้นไป)

คัดลอกโปรเจกต์ไปไว้บน server แล้วรันในโฟลเดอร์นั้น

```bash
npm ci
npm run build
npm start                 # http://<IP ของ server>:8080  (เปลี่ยนพอร์ต: PORT=9000 npm start)
```

ให้รันเองหลัง restart เครื่อง (Linux) สร้าง `/etc/systemd/system/cs-app.service` โดยแก้ `User`, `WorkingDirectory` และ path ของ node (`which node`)

```ini
[Unit]
Description=CS App download page
After=network.target

[Service]
User=csapp
WorkingDirectory=/opt/cs-app
ExecStart=/usr/bin/node server/index.mjs
Environment=PORT=8080
Restart=always

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl enable --now cs-app
journalctl -u cs-app -f   # ดูว่าใครโหลด หรือใส่รหัสผิด
```

### วิธีง่าย: `npm run manage`

```bash
npm run manage
```

ถามทีละข้อ (ไฟล์ APK, ช่อง, เวอร์ชัน, What's new, ชื่อเจ้าของรหัส) แล้วแสดงคำสั่งให้ดูก่อนรัน
เลือกได้ว่าจะอัปโหลด APK, สร้างรหัสผ่าน หรือทำทั้งสองอย่าง

- ครั้งแรกจะถามว่า server คือเครื่องนี้ หรือเครื่องอื่นผ่าน SSH (เปลี่ยนทีหลัง: `npm run manage -- --setup`)
- แบบ SSH รันจากเครื่องตัวเองได้ ไม่ต้องล็อกอินเข้า server เอง ต้องติดตั้งโปรเจกต์บน server (Linux) ไว้ก่อน
- user ที่ใช้ SSH ต้องเป็น user เดียวกับที่รันเว็บ (`User=` ใน systemd) ไม่อย่างนั้นเว็บจะอ่านไฟล์รหัสผ่านไม่ได้
- ตอบ `n` ตอนท้าย ถ้าอยาก copy คำสั่งไปรันเอง

### เพิ่ม APK ด้วยคำสั่งเอง

ส่งไฟล์ APK ไปที่ server แล้วรันคำสั่งเดิมบน server โดยเติม `--internal` ไม่ต้อง build หรือ restart

```bash
npm run release -- cs-app.apk --channel uat --version 1.0.7 --notes "แก้บัค A" --internal
```

`remove`, `prune` และ `ios` ใช้ `--internal` ได้เหมือนกัน

### สร้างรหัสผ่านด้วยคำสั่งเอง (รันบน server)

```bash
npm run password -- --channel uat --label "QA team"
npm run password -- --channel production --label "Branch A" --days 30   # หมดอายุใน 30 วัน
npm run password -- --channel all --label "IT"                          # ใช้ได้ทั้งสองช่อง
npm run password -- --list
npm run password -- --revoke a1b2c3                                     # ยกเลิกด้วย id
```

- รหัสแสดงครั้งเดียวตอนสร้าง ถ้าลืมให้ยกเลิกแล้วสร้างใหม่
- รหัสเดียวใช้ซ้ำได้จนกว่าจะหมดอายุหรือถูกยกเลิก แยกรหัสตามทีมจะได้ยกเลิกทีละทีมได้
- ใส่ผิดเกิน 10 ครั้งใน 10 นาที เครื่องนั้น (IP) ต้องรอก่อนลองใหม่

### iPhone

- ใช้รหัสผ่านเดียวกับ Android ของช่องนั้น server ซ่อนลิงก์ TestFlight ไว้จนกว่ารหัสจะถูก
- เปลี่ยนลิงก์หรือเลขเวอร์ชัน (รันบน server): `npm run ios -- --channel uat --url <ลิงก์> --version "1.0.7 (42)" --internal`
- **ลิงก์ที่เคยอยู่ใน repo นี้เป็น Public ไปแล้ว** คนที่มีลิงก์เดิมเข้า TestFlight ได้โดยไม่ต้องใส่รหัส
  ให้สร้างกลุ่มใหม่ใน TestFlight เพื่อเอา public link ใหม่ ปิด public link ของกลุ่มเดิม แล้วตั้งลิงก์ใหม่ด้วย `--internal` เท่านั้น
- รหัสกันได้ตอนขอลิงก์ คนที่ได้ลิงก์ไปแล้วยังส่งต่อได้ ตั้งจำนวนคนสูงสุดของ public link ได้ใน App Store Connect

### ควรใช้ HTTPS

ถ้าเปิดด้วย `http://` คนในเครือข่ายเดียวกันอาจดักรหัสได้ ให้วาง nginx ไว้ข้างหน้า แล้วตั้ง `HOST=127.0.0.1` และ `TRUST_PROXY=1` ให้ตัวเว็บ

```nginx
location / {
    proxy_pass http://127.0.0.1:8080;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
}
```

### ก่อนเลิกใช้ GitHub

APK บน GitHub Releases ยังโหลดได้โดยไม่ต้องใส่รหัส เมื่อ internal server พร้อมแล้วให้ลบ release เก่าและปิด GitHub Pages

---

## ลบเวอร์ชันเก่า

```bash
# ลบทีละเวอร์ชัน
npm run remove -- --channel uat --version 1.0.6

# เก็บไว้แค่ 10 เวอร์ชันล่าสุดของแต่ละช่อง ที่เก่ากว่านั้นลบทิ้ง
npm run prune -- --keep 10

# เฉพาะช่อง UAT เก็บไว้ 3 เวอร์ชัน
npm run prune -- --keep 3 --channel uat

# ดูก่อนว่าจะลบอะไร โดยยังไม่ลบจริง
npm run prune -- --keep 10 --dry-run
```

- แสดงรายการแล้วถามยืนยัน `(y/N)` ก่อนลบทุกครั้ง (ใส่ `--yes` เพื่อข้ามการถาม)
- ลบทั้ง GitHub Release (รวม tag) และรายการใน `releases.json` แล้ว push ให้ ลบแล้วกู้คืนไม่ได้
- "ล่าสุด" คือเวอร์ชันที่เพิ่มทีหลังสุด และ `prune` จะเก็บเวอร์ชันล่าสุดไว้เสมอ
- ถ้าลบเวอร์ชันล่าสุดด้วย `remove` เวอร์ชันก่อนหน้าจะขึ้นเป็นเวอร์ชันล่าสุดแทน

---

## ทดสอบในเครื่อง

```bash
npm install      # ครั้งแรกครั้งเดียว
npm run dev      # http://localhost:5173
```

QR code บนหน้าเว็บชี้ไปที่ลิงก์ GitHub Releases โดยตรง มือถือสแกนได้ทันทีแม้เปิดหน้าเว็บผ่าน localhost

---

## Production กับ UAT

หน้าเว็บแยกเป็น 2 ช่อง สลับได้ด้วยปุ่มมุมขวาบน
- **Production** (สีแดง) คือเวอร์ชันใช้งานจริง และเป็นหน้าแรกที่ทุกคนเห็น
- **UAT** (สีส้ม มี tag "Test build") คือเวอร์ชันทดสอบ ส่งลิงก์ตรงให้ทีมทดสอบได้ด้วย `?channel=uat`

## ภาษา (EN / TH)

หน้าเว็บเปิดเป็นภาษาอังกฤษก่อนเสมอ ผู้ใช้กดสลับ EN / TH ได้ที่มุมขวาบน และเบราว์เซอร์จะจำภาษาที่เลือกไว้
ส่งลิงก์ภาษาไทยตรง ๆ ได้ด้วย `?lang=th` เช่น `...github.io/cs-app-download/?lang=th&channel=uat`

- ข้อความบนหน้าเว็บทั้งหมดอยู่ใน `src/i18n/messages.js` (ก้อน `en` และ `th`)
- ข้อความใน `releases.json` เช่น description, caption ของภาพ และ release notes เขียนได้ 2 แบบ
  - ข้อความเดียว: `"notes": ["Fixed login bug"]` (แสดงเหมือนกันทุกภาษา)
  - แยกภาษา: `"notes": [{ "en": "Fixed login bug", "th": "แก้บัคเข้าสู่ระบบ" }]`
  ถ้าไม่มีภาษาที่เลือก จะแสดงภาษาอังกฤษแทน

## ภาพหน้าจอแอป (App preview)

วางภาพไว้ใน `public/screenshots/` แล้วแก้รายการใน `app.screenshots` ของ `public/apk/releases.json`
แต่ละภาพมี `src`, `caption` และ `description` (ใส่แยกภาษาได้แบบ `{ "en": "...", "th": "..." }`)
ถ้าลบ `screenshots` ออก ส่วน App preview จะซ่อนเอง

## โลโก้และสี

- โลโก้อยู่ที่ `public/logo.png` (ใช้เป็นทั้งไอคอนบนหน้าเว็บและ favicon) เปลี่ยนโดยวางไฟล์ใหม่ทับชื่อเดิม
- สีหลักของแบรนด์ (#8D191B) และสีอื่น ๆ แก้ได้ที่ด้านบนของ `src/index.css`
- ชื่อแอป คำอธิบาย และ Android ขั้นต่ำ แก้ได้ที่ส่วน `app` ใน `public/apk/releases.json`

---

## คำสั่งทั้งหมด

| คำสั่ง | ทำอะไร |
| --- | --- |
| `npm run dev` | รันในเครื่อง แก้โค้ดแล้วหน้าเว็บอัปเดตทันที |
| `npm run release -- <apk> --channel uat --version x.y.z` | อัปโหลด APK ขึ้น GitHub Releases + อัปเดตหน้าเว็บ |
| `npm run ios -- --channel uat --url <TestFlight / App Store link>` | ตั้งปุ่มติดตั้งบน iPhone |
| `npm run remove -- --channel uat --version x.y.z` | ลบเวอร์ชันที่ระบุ |
| `npm run prune -- --keep 10` | เก็บไว้แค่ 10 เวอร์ชันล่าสุดของแต่ละช่อง |
| `npm run build` | build ไว้ใน `dist/` (GitHub Actions ทำให้เองตอน push) |
| `npm run manage` | ถาม-ตอบ: อัปโหลด APK ขึ้น internal server และสร้างรหัสผ่าน |
| `docker compose up -d --build` | รันเว็บแบบใส่รหัสผ่านใน Docker |
| `npm start` | รันเว็บบน internal server (ต้อง build ก่อน) |
| `npm run password -- --channel uat --label "QA"` | สร้างรหัสผ่านสำหรับโหลดบน internal server |
| `npm run lint` | ตรวจโค้ดด้วย oxlint |

## โครงสร้างโปรเจกต์

```
app_hosting/
├── .github/workflows/
│   └── deploy.yml          # build + deploy ขึ้น GitHub Pages เมื่อ push เข้า main
├── Dockerfile              # image ของเว็บแบบใส่รหัสผ่าน
├── compose.yaml            # docker compose up (พอร์ต + โฟลเดอร์ storage/)
├── index.html
├── vite.config.js          # ตั้งค่า Vite (base path สำหรับ GitHub Pages, alias @)
├── scripts/
│   ├── add-release.mjs     # npm run release
│   ├── remove-release.mjs  # npm run remove / prune
│   ├── set-ios.mjs         # npm run ios (ลิงก์ TestFlight / App Store)
│   ├── manage.mjs          # npm run manage (ถาม-ตอบ: อัปโหลด APK + สร้างรหัส)
│   ├── password.mjs        # npm run password (รหัสผ่านสำหรับโหลด)
│   └── lib/common.mjs      # ส่วนที่ใช้ร่วมกัน (gh, git, releases.json)
├── server/                 # เว็บเซิร์ฟเวอร์ของ internal server
│   ├── index.mjs           # npm start: แสดงหน้าเว็บ ตรวจรหัส ส่งไฟล์ APK
│   └── passwords.mjs       # สร้าง / ตรวจ / ยกเลิกรหัสผ่าน
├── storage/                # APK + รายการเวอร์ชัน + รหัสผ่าน (มีเฉพาะบน server ไม่ขึ้น git)
├── public/
│   ├── logo.png            # โลโก้แอป / favicon
│   ├── screenshots/        # ภาพหน้าจอแอปสำหรับส่วน App preview
│   └── apk/
│       └── releases.json   # รายการเวอร์ชันของทั้งสองช่อง (หน้าเว็บอ่านไฟล์นี้)
└── src/
    ├── main.jsx            # จุดเริ่มต้น + โหลดฟอนต์
    ├── App.jsx
    ├── index.css           # สี ฟอนต์ ค่าพื้นฐานทั้งแอป
    ├── i18n/
    │   ├── messages.js     # ข้อความทุกภาษา (en, th)
    │   └── LanguageProvider.jsx
    ├── pages/
    │   ├── DownloadPage.jsx
    │   └── DownloadPage.css
    ├── components/
    │   ├── AppIcon.jsx        # ไอคอนแอป
    │   ├── AppPreview.jsx     # ภาพหน้าจอแอป + หน้าต่างขยายภาพ
    │   ├── ChannelSwitch.jsx  # ปุ่มสลับ Production / UAT
    │   ├── LanguageSwitch.jsx # ปุ่มสลับ EN / TH
    │   ├── LatestRelease.jsx  # เวอร์ชันล่าสุด + ปุ่มดาวน์โหลด
    │   ├── DownloadButton.jsx # ปุ่มโหลด (ถามรหัสถ้าไฟล์ต้องใช้รหัส)
    │   ├── IosButton.jsx      # ปุ่มติดตั้งบน iPhone (ถามรหัสบน internal server)
    │   ├── PasswordDialog.jsx # หน้าต่างใส่รหัสผ่าน
    │   ├── QrTag.jsx          # QR code สำหรับสแกนจากคอม
    │   ├── InstallSteps.jsx   # ขั้นตอนติดตั้ง
    │   ├── ReleaseHistory.jsx # เวอร์ชันก่อนหน้า
    │   └── CopyText.jsx       # SHA-256 + ปุ่มคัดลอก
    ├── hooks/                 # useReleases, useChannel, useI18n, usePlatform
    └── utils/
        ├── channels.js        # ตั้งค่าช่อง Production / UAT
        └── format.js          # ขนาดไฟล์ วันที่ และ URL (รองรับ base path ของ GitHub Pages)
```
