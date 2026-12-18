# CS App: หน้าดาวน์โหลดแอป

หน้าเว็บสำหรับแจกแอป CS ให้พนักงานติดตั้งบน Android (ไฟล์ APK) และ iPhone (TestFlight / App Store)
มี 2 ช่อง คือ **Production** (ใช้งานจริง) และ **UAT** (ทดสอบ)

เว็บรันบน internal server และต้องใส่รหัสผ่านก่อนโหลด

> ⚠️ repo นี้เป็น **Public** ห้ามใส่รหัสผ่าน, API key หรือลิงก์ TestFlight ที่ต้องการปิดเป็นความลับ

**สารบัญ:** [เริ่มใช้งาน](#เริ่มใช้งาน) · [งานประจำ](#งานประจำ) · [ติดตั้งบน server จริง](#ติดตั้งบน-server-จริง) · [iPhone](#iphone) · [ปรับแต่งหน้าเว็บ](#ปรับแต่งหน้าเว็บ) · [สำหรับนักพัฒนา](#สำหรับนักพัฒนา)

---

## เริ่มใช้งาน

ต้องมี Docker และ Node.js 22.12 ขึ้นไป (Node.js ใช้กับคำสั่ง `npm run ...`)

```bash
docker compose up -d --build     # เปิดเว็บที่ http://localhost:8080
npm run manage                   # เพิ่ม APK และสร้างรหัสผ่าน
```

| ต้องการ | คำสั่ง |
| --- | --- |
| ดูว่าใครโหลด หรือใส่รหัสผิด | `docker compose logs -f` |
| ปิดเว็บ (ข้อมูลไม่หาย) | `docker compose down` |
| ใช้โค้ดเวอร์ชันใหม่ | `docker compose up -d --build` |
| เปลี่ยนพอร์ต | `PORT=9000 docker compose up -d` |
| หา IP ของ Mac เพื่อเปิดจากมือถือใน Wi-Fi เดียวกัน | `ipconfig getifaddr en0` แล้วเข้า `http://<IP>:8080` |

ผู้ใช้จะเห็นแบบนี้:

```
Android:  กด Download APK       → ใส่รหัส → เริ่มโหลด APK ทันที
iPhone:   กด Install on iPhone  → ใส่รหัส → เปิด TestFlight ทันที
รหัสผิด:  ขึ้น "Invalid password" และโหลดไม่ได้
```

---

## งานประจำ

### เพิ่ม APK และสร้างรหัสผ่าน

```bash
npm run manage
```

ตอบคำถามทีละข้อ แล้วดูคำสั่งก่อนกด `y` เพื่อรัน หน้าเว็บอัปเดตทันที ไม่ต้อง build หรือ restart

ครั้งแรกจะถามว่า server อยู่ที่ไหน (เปลี่ยนทีหลังด้วย `npm run manage -- --setup`)
- **On this computer:** เว็บรันอยู่ในเครื่องนี้
- **On another server, over SSH:** รันจากเครื่องตัวเอง แล้วส่งไฟล์ไปที่ server ให้

หรือรันคำสั่งเองบนเครื่องที่เปิดเว็บ:

```bash
npm run release -- app.apk --channel uat --version 1.0.7 --notes "แก้บัค A" --notes "เพิ่ม B" --internal
```

- **ต้องมี `--internal`** ถ้าไม่ใส่ APK จะถูกอัปโหลดขึ้น GitHub ให้ทุกคนโหลดได้ (`remove`, `prune` และ `ios` ก็ต้องใส่เช่นกัน)
- `--channel` ใช้ `production` (หรือ `prod`) หรือ `uat`
- `--notes-file notes.txt` อ่าน What's new จากไฟล์ (1 บรรทัด = 1 ข้อ)
- `--date 2026-12-01` กำหนดวันที่เอง (ไม่ใส่ = วันนี้)
- **เวอร์ชันที่เพิ่มทีหลังสุดจะแสดงเป็นเวอร์ชันล่าสุด** ไม่ได้ดูจากเลขเวอร์ชัน

### รหัสผ่าน

```bash
npm run password -- --channel uat --label "QA team"
npm run password -- --channel production --label "Branch A" --days 30   # หมดอายุใน 30 วัน
npm run password -- --channel all --label "IT"                          # ใช้ได้ทั้งสองช่อง
npm run password -- --list
npm run password -- --revoke a1b2c3                                     # ยกเลิกด้วย id จาก --list
```

- รหัสแสดง**ครั้งเดียว**ตอนสร้าง ถ้าลืมให้ยกเลิกแล้วสร้างใหม่
- รหัสเดียวใช้ได้ทั้ง Android และ iPhone และใช้ซ้ำได้จนกว่าจะหมดอายุหรือถูกยกเลิก
- ควรแยกรหัสตามทีม จะได้ยกเลิกทีละทีมและเห็นใน log ว่ารหัสของทีมไหนถูกใช้
- ใส่ผิดครบ 10 ครั้งใน 10 นาที IP นั้นต้องรอ (ล้างการนับด้วย `docker compose restart`)
  ใน Docker Desktop ทุกเครื่องอาจเห็นเป็น IP เดียวกัน จึงอาจต้องรอพร้อมกันทุกคน

### ลบเวอร์ชันเก่า

```bash
npm run remove -- --channel uat --version 1.0.6 --internal     # ลบเวอร์ชันเดียว
npm run prune -- --keep 10 --internal                          # เก็บแค่ 10 เวอร์ชันล่าสุดของแต่ละช่อง
npm run prune -- --keep 3 --channel uat --dry-run --internal   # ดูก่อนว่าจะลบอะไร ยังไม่ลบจริง
```

มีการถามยืนยันก่อนลบ ลบแล้วกู้คืนไม่ได้

### สำรองข้อมูล

APK, รายการเวอร์ชัน, ลิงก์ iPhone และรหัสผ่านอยู่ใน `storage/` ทั้งหมด และไม่ขึ้น git ให้สำรองโฟลเดอร์นี้ไว้เสมอ

---

## ติดตั้งบน server จริง

ใช้ Linux ที่มี Docker และ Node.js 22.12 ขึ้นไป และเปิดพอร์ต 8080 ให้เฉพาะเครือข่ายภายใน

```bash
# 1. บน server: ดึงโค้ด
sudo mkdir -p /opt/cs-app && sudo chown $USER /opt/cs-app
git clone https://github.com/SINGTHOUX/cs-app-download.git /opt/cs-app

# 2. บนเครื่องเดิม: ส่ง APK และรหัสผ่านไป (ถ้าเริ่มใหม่ ให้รัน mkdir /opt/cs-app/storage บน server แทน)
scp -r storage user@server:/opt/cs-app/

# 3. บน server: เปิดเว็บ
cd /opt/cs-app
echo "APP_USER=$(id -u):$(id -g)" > .env
docker compose up -d --build
```

- `APP_USER` ทำให้ container อ่านไฟล์ใน `storage/` ได้ ต้องเป็น user เดียวกับที่ใช้ SSH ใน `npm run manage`
- อัปเดตโค้ด: `git pull && docker compose up -d --build`

### HTTPS

ควรใช้ก่อนเปิดใช้งานจริง เพราะ `http://` ทำให้คนในเครือข่ายเดียวกันอาจดักรหัสได้
วาง nginx ที่มี certificate ไว้ข้างหน้า:

```nginx
location / {
    proxy_pass http://127.0.0.1:8080;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
}
```

แล้วแก้ `compose.yaml` ให้เข้าได้ผ่าน nginx เท่านั้น และให้เว็บเห็น IP จริงของผู้ใช้:

```yaml
    ports:
      - '127.0.0.1:8080:8080'
    environment:
      TRUST_PROXY: '1'
```

### ไม่ใช้ Docker

```bash
npm ci && npm run build && npm start
```

ตั้งค่าผ่าน environment: `PORT`, `HOST`, `TRUST_PROXY`, `STORAGE_DIR` (ดูคำอธิบายใน `server/index.mjs`)
ถ้ามี nginx อยู่ข้างหน้า ให้ตั้ง `HOST=127.0.0.1` และ `TRUST_PROXY=1`

<details>
<summary>ให้เว็บเปิดเองหลัง restart เครื่อง (systemd)</summary>

สร้าง `/etc/systemd/system/cs-app.service` โดยแก้ `User` และ path ของ node (ดูจาก `which node`)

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
journalctl -u cs-app -f      # ดู log
```

</details>

---

## iPhone

iPhone ติดตั้งไฟล์จากเว็บโดยตรงไม่ได้ เว็บจึงพาไปที่ TestFlight หรือ App Store แล้วผู้ใช้กด Install เอง

```bash
npm run ios -- --channel uat --url https://testflight.apple.com/join/AbCd1234 --version "1.0.7 (42)" --internal
npm run ios -- --channel uat --remove --internal      # เอาปุ่ม iPhone ของช่องนี้ออก
```

- **ต้องมี `--internal`** ถ้าไม่ใส่ ลิงก์จะถูก push ขึ้น GitHub ให้ทุกคนเห็น
- `--version` คือเลขที่แสดงบนเว็บ เมื่อมี build ใหม่ให้รันคำสั่งเดิมด้วยเลขใหม่
- build บน TestFlight หมดอายุใน 90 วัน
- คนที่ใส่รหัสถูกแล้วยังส่งลิงก์ต่อได้ จำกัดจำนวนคนได้ที่ public link ใน App Store Connect

**สร้างลิงก์ TestFlight:** App Store Connect → แอป → TestFlight → (+) External Testing สร้างกลุ่ม → Add Builds → Submit Review →
หลังผ่านรีวิว กด Create Public Link → Open to Anyone → Confirm

**เปลี่ยนลิงก์ที่หลุดไปแล้ว:** สร้างกลุ่มใหม่เพื่อเอาลิงก์ใหม่ ตั้งด้วย `--internal` ทดสอบ แล้วปิด public link ของกลุ่มเดิม

<details>
<summary>Production แบบไม่หมดอายุ: App Store unlisted</summary>

แอปอยู่บน App Store แต่ค้นหาไม่เจอ เปิดได้จากลิงก์ตรงเท่านั้น และอัปเดตเหมือนแอปทั่วไป

1. App Store Connect → สร้าง version ใหม่ → ตั้ง Release เป็น **Manually release** (กันแอปขึ้นแบบ public ก่อนได้อนุมัติ)
2. ใน **App Review Information** ใส่บัญชีทดสอบให้ Apple ล็อกอินได้ และเขียนใน Review Notes ว่า
   "This app is for Lao Bullion Bank customer service staff only. We are requesting unlisted app distribution."
3. Submit for Review
4. เจ้าของบัญชี Apple Developer (Account Holder) ส่งคำขอที่ https://developer.apple.com/contact/request/unlisted-app/
5. ได้อนุมัติแล้ว Distribution Method จะเป็น Unlisted → กด Release → copy ลิงก์ `https://apps.apple.com/...`
6. ตั้งลิงก์ด้วย `npm run ios` เหมือนด้านบน

ทุกเวอร์ชันต้องผ่าน App Review และใช้กับแอปที่เป็น beta ไม่ได้ UAT จึงใช้ TestFlight ต่อ

</details>

---

## ปรับแต่งหน้าเว็บ

| ต้องการแก้ | แก้ที่ |
| --- | --- |
| ชื่อแอป คำอธิบาย Android ขั้นต่ำ รายการภาพหน้าจอ | ส่วน `app` ใน `storage/releases.json` |
| ไฟล์ภาพหน้าจอ | `public/screenshots/` |
| โลโก้และ favicon | `public/logo.png` |
| สี | ด้านบนของ `src/index.css` (สีของ UAT อยู่ใน `src/pages/DownloadPage.css`) |
| ข้อความบนเว็บ (EN / TH) | `src/i18n/messages.js` |

- แก้ `storage/releases.json` มีผลทันที ไฟล์อื่นต้องรัน `docker compose up -d --build`
- `storage/releases.json` สร้างจาก `public/apk/releases.json` แค่ครั้งแรก หลังจากนั้นแยกกัน
- ข้อความใน `releases.json` แยกภาษาได้ เช่น `"notes": [{ "en": "Fixed login bug", "th": "แก้บัคเข้าสู่ระบบ" }]`
- ลิงก์ตรง: `?channel=uat` เปิดช่อง UAT, `?lang=th` เปิดภาษาไทย

**ลง UAT และ Production ในเครื่องเดียวกัน:** ตั้ง `applicationIdSuffix ".uat"` ให้ UAT ใน `build.gradle` ไม่อย่างนั้นจะติดตั้งทับกัน

---

## สำหรับนักพัฒนา

สร้างด้วย React + [Vite](https://vite.dev/) ส่วน server ใช้ Node.js อย่างเดียว ไม่มี package เสริม

```bash
npm install
npm run dev      # http://localhost:5173 (ข้อมูลจาก public/apk/releases.json ไม่มีรหัสผ่าน)
npm run lint
```

ทดสอบส่วนรหัสผ่านด้วย `docker compose up -d --build` หรือ `npm run build && npm start`

```
├── Dockerfile, compose.yaml   # เปิดเว็บบน internal server
├── server/
│   ├── index.mjs              # แสดงหน้าเว็บ ตรวจรหัส ส่งไฟล์ APK
│   └── passwords.mjs          # สร้าง / ตรวจ / ยกเลิกรหัสผ่าน
├── scripts/
│   ├── manage.mjs             # npm run manage
│   ├── add-release.mjs        # npm run release
│   ├── remove-release.mjs     # npm run remove / prune
│   ├── set-ios.mjs            # npm run ios
│   ├── password.mjs           # npm run password
│   └── lib/common.mjs         # ส่วนที่ใช้ร่วมกัน
├── storage/                   # ข้อมูลของ internal server (ไม่ขึ้น git)
├── public/                    # โลโก้ ภาพหน้าจอ และ releases.json ตั้งต้น
└── src/                       # หน้าเว็บ: pages, components, hooks, i18n, utils
```
