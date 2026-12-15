// ข้อความทั้งหมดบนหน้าเว็บ แยกตามภาษา
// เพิ่มภาษาใหม่: copy ก้อน en แล้วแปล จากนั้นเพิ่มใน LANGUAGES ด้านล่าง

const en = {
  language: 'Language',
  loading: 'Loading versions…',
  loadErrorTitle: 'Couldn’t load the version list',
  loadErrorHttp: (status) => `releases.json returned HTTP ${status}.`,
  loadErrorHint: 'Check that public/apk/releases.json exists and is valid JSON.',
  internalOnly: 'Internal use only',
  pageTitle: (app, isUat) => (isUat ? `Download ${app} (UAT)` : `Download ${app}`),
  chooseChannel: 'Choose release channel',
  noneYet: 'None yet',
  emptyTitle: (channel) => `No ${channel} version yet`,
  emptyBody: 'Run this command in the project folder to add an APK to this channel, then refresh the page.',
  emptyNotes: 'First release',
  latestVersion: (channel) => `Latest ${channel} version`,
  testBuild: 'Test build',
  updated: (date) => `Updated ${date}`,
  androidMin: (version) => `Android ${version} or later`,
  iosOnly: 'This app only works on Android. It can’t be installed on iPhone or iPad.',
  download: 'Download APK',
  downloadUat: 'Download APK (UAT)',
  whatsNew: 'What’s new',
  qrTitle: (version) => `QR code to download version ${version}`,
  scanTitle: 'Scan with an Android phone',
  scanBody: 'Point the camera at the code and the download starts right away.',
  localhostWarn:
    'This code points to localhost, which a phone can’t open. Open this page using your computer’s IP address instead (see the Network URL printed by npm run dev).',
  previewTitle: 'App preview',
  screenAlt: (caption) => `${caption} screen`,
  previousScreen: 'Previous screen',
  nextScreen: 'Next screen',
  close: 'Close',
  count: (current, total) => `${current} of ${total}`,
  installTitle: 'How to install on Android',
  steps: [
    {
      title: 'Download the file',
      body: 'Tap Download APK on your phone, or scan the QR code on your computer screen. Wait for the download to finish.',
    },
    {
      title: 'Open the .apk file',
      body: 'Tap the “Download complete” notification, or open the Files app and go to Downloads.',
    },
    {
      title: 'Allow the install',
      body: 'If you see that installs from this source aren’t allowed, tap Settings, turn on “Allow from this source”, then go back.',
    },
    {
      title: 'Install',
      body: 'Tap Install. If Play Protect warns you, tap “Install anyway”. This is an internal company app, so it isn’t on the Play Store.',
    },
  ],
  previousVersions: 'Previous versions',
  previousHint: 'Only use these if the latest version has a problem and you need to roll back.',
  downloadSize: (size) => `Download ${size}`,
  sha256Of: (file) => `SHA-256 of ${file}`,
  copy: 'Copy',
  copied: 'Copied',
  iconAlt: (name) => `${name} icon`,
  installOnIphone: 'Install on iPhone',
  installOnIphoneUat: 'Install on iPhone (UAT)',
  viaTestflight: 'Installs with TestFlight',
  viaAppStore: 'Installs from the App Store',
  scanBodyIosStore: 'Point the Camera at the code to open the App Store and install the app.',
  iosStoreSteps: [
    {
      title: 'Open the install link',
      body: 'On your iPhone, tap Install on iPhone, or scan the QR code on your computer screen with the Camera app.',
    },
    {
      title: 'Tap Get',
      body: 'The App Store opens on the CS App page. Tap Get, or the cloud icon if you had it before. Use Face ID or your Apple Account password if asked.',
    },
    {
      title: 'Open the app',
      body: 'Open CS App from your home screen. New versions arrive through the App Store like any other app.',
    },
  ],
  iphoneBuild: 'iPhone',
  qrTargets: 'Phone type',
  qrAndroid: 'Android',
  qrIphone: 'iPhone',
  scanTitleIos: 'Scan with an iPhone',
  scanBodyIos: 'Point the Camera at the code to open TestFlight and install the app.',
  installTitleAll: 'How to install',
  iosSteps: [
    {
      title: 'Open the install link',
      body: 'On your iPhone, tap Install on iPhone, or scan the QR code on your computer screen with the Camera app.',
    },
    {
      title: 'Get TestFlight (first time only)',
      body: 'If the page asks for TestFlight, tap View in App Store, then Get. Come back to this page and tap Install on iPhone again.',
    },
    {
      title: 'Accept and install',
      body: 'In TestFlight, tap Accept, then Install. You don’t need to type an email.',
    },
    {
      title: 'Open and update',
      body: 'Open CS App from your home screen. When a new version is out, open TestFlight and tap Update.',
    },
  ],
}

const th = {
  language: 'ภาษา',
  loading: 'กำลังโหลดข้อมูลเวอร์ชัน…',
  loadErrorTitle: 'โหลดรายการเวอร์ชันไม่ได้',
  loadErrorHttp: (status) => `releases.json ตอบกลับเป็น HTTP ${status}`,
  loadErrorHint: 'ตรวจว่ามีไฟล์ public/apk/releases.json อยู่ และเป็น JSON ที่ถูกต้อง',
  internalOnly: 'ใช้ภายในเท่านั้น',
  pageTitle: (app, isUat) => (isUat ? `ดาวน์โหลด ${app} (UAT)` : `ดาวน์โหลด ${app}`),
  chooseChannel: 'เลือกช่องทาง',
  noneYet: 'ยังไม่มี',
  emptyTitle: (channel) => `ยังไม่มีเวอร์ชัน ${channel}`,
  emptyBody: 'เพิ่ม APK เข้าช่องนี้ด้วยคำสั่งนี้ในโฟลเดอร์โปรเจกต์ แล้วรีเฟรชหน้านี้',
  emptyNotes: 'เวอร์ชันแรก',
  latestVersion: (channel) => `เวอร์ชันล่าสุดของ ${channel}`,
  testBuild: 'เวอร์ชันทดสอบ',
  updated: (date) => `อัปเดต ${date}`,
  androidMin: (version) => `Android ${version} ขึ้นไป`,
  iosOnly: 'แอปนี้ใช้ได้กับ Android เท่านั้น ติดตั้งบน iPhone หรือ iPad ไม่ได้',
  download: 'ดาวน์โหลด APK',
  downloadUat: 'ดาวน์โหลด APK (UAT)',
  whatsNew: 'มีอะไรใหม่',
  qrTitle: (version) => `QR code สำหรับดาวน์โหลดเวอร์ชัน ${version}`,
  scanTitle: 'สแกนด้วยมือถือ Android',
  scanBody: 'เปิดกล้องแล้วส่องที่ QR ไฟล์จะเริ่มโหลดทันที',
  localhostWarn:
    'ตอนนี้ QR ชี้ไปที่ localhost ซึ่งมือถือเปิดไม่ได้ ให้เปิดหน้านี้ผ่าน IP ของเครื่อง (ดู Network URL ตอนรัน npm run dev)',
  previewTitle: 'ภาพตัวอย่างแอป',
  screenAlt: (caption) => `หน้าจอ ${caption}`,
  previousScreen: 'หน้าจอก่อนหน้า',
  nextScreen: 'หน้าจอถัดไป',
  close: 'ปิด',
  count: (current, total) => `${current} จาก ${total}`,
  installTitle: 'วิธีติดตั้งบน Android',
  steps: [
    {
      title: 'ดาวน์โหลดไฟล์',
      body: 'กดปุ่มดาวน์โหลดบนมือถือ หรือสแกน QR จากหน้าจอคอม แล้วรอให้ไฟล์โหลดเสร็จ',
    },
    {
      title: 'เปิดไฟล์ .apk',
      body: 'แตะการแจ้งเตือนว่าดาวน์โหลดเสร็จ หรือเปิดแอป Files แล้วไปที่โฟลเดอร์ Downloads',
    },
    {
      title: 'อนุญาตการติดตั้ง',
      body: 'ถ้าขึ้นว่าไม่อนุญาตให้ติดตั้งจากแหล่งนี้ กด "การตั้งค่า" แล้วเปิด "อนุญาตจากแหล่งนี้" จากนั้นกดย้อนกลับ',
    },
    {
      title: 'กดติดตั้ง',
      body: 'กด "ติดตั้ง" ถ้า Play Protect เตือน ให้กด "ติดตั้งต่อไป" เพราะเป็นแอปภายในบริษัทที่ไม่ได้อยู่บน Play Store',
    },
  ],
  previousVersions: 'เวอร์ชันก่อนหน้า',
  previousHint: 'ใช้เมื่อเวอร์ชันล่าสุดมีปัญหาและต้องย้อนกลับเท่านั้น',
  downloadSize: (size) => `ดาวน์โหลด ${size}`,
  sha256Of: (file) => `SHA-256 ของ ${file}`,
  copy: 'คัดลอก',
  copied: 'คัดลอกแล้ว',
  iconAlt: (name) => `ไอคอน ${name}`,
  installOnIphone: 'ติดตั้งบน iPhone',
  installOnIphoneUat: 'ติดตั้งบน iPhone (UAT)',
  viaTestflight: 'ติดตั้งผ่าน TestFlight',
  viaAppStore: 'ติดตั้งจาก App Store',
  scanBodyIosStore: 'เปิดกล้องแล้วส่องที่ QR จะเปิด App Store เพื่อติดตั้งแอป',
  iosStoreSteps: [
    {
      title: 'เปิดลิงก์ติดตั้ง',
      body: 'บน iPhone กดปุ่ม "ติดตั้งบน iPhone" หรือใช้กล้องสแกน QR จากหน้าจอคอม',
    },
    {
      title: 'กด รับ (Get)',
      body: 'App Store จะเปิดหน้า CS App ให้กด รับ (Get) หรือรูปก้อนเมฆถ้าเคยติดตั้งแล้ว ถ้าระบบถามให้ใช้ Face ID หรือรหัส Apple Account',
    },
    {
      title: 'เปิดใช้งาน',
      body: 'เปิด CS App จากหน้าจอหลัก เวอร์ชันใหม่จะอัปเดตผ่าน App Store เหมือนแอปทั่วไป',
    },
  ],
  iphoneBuild: 'iPhone',
  qrTargets: 'ประเภทมือถือ',
  qrAndroid: 'Android',
  qrIphone: 'iPhone',
  scanTitleIos: 'สแกนด้วย iPhone',
  scanBodyIos: 'เปิดกล้องแล้วส่องที่ QR จะเปิด TestFlight เพื่อติดตั้งแอป',
  installTitleAll: 'วิธีติดตั้ง',
  iosSteps: [
    {
      title: 'เปิดลิงก์ติดตั้ง',
      body: 'บน iPhone กดปุ่ม "ติดตั้งบน iPhone" หรือใช้กล้องสแกน QR จากหน้าจอคอม',
    },
    {
      title: 'ลง TestFlight (ครั้งแรกครั้งเดียว)',
      body: 'ถ้าหน้าเว็บให้ลง TestFlight กด View in App Store แล้วกด Get จากนั้นกลับมาหน้านี้แล้วกด "ติดตั้งบน iPhone" อีกครั้ง',
    },
    {
      title: 'กด Accept แล้ว Install',
      body: 'ในแอป TestFlight กด Accept แล้วกด Install ไม่ต้องกรอกอีเมล',
    },
    {
      title: 'เปิดใช้งานและอัปเดต',
      body: 'เปิด CS App จากหน้าจอหลัก เมื่อมีเวอร์ชันใหม่ ให้เปิด TestFlight แล้วกด Update',
    },
  ],
}

export const MESSAGES = { en, th }

// ภาษาที่มีให้เลือก (ตัวแรกคือค่าเริ่มต้น)
export const LANGUAGES = [
  { id: 'en', label: 'EN', name: 'English', locale: 'en-GB' },
  { id: 'th', label: 'TH', name: 'ไทย', locale: 'th-TH' },
]

export const DEFAULT_LANGUAGE = LANGUAGES[0].id
