#!/usr/bin/env node
// ตัวช่วยแบบถาม-ตอบ: อัปโหลด APK ขึ้น internal server และ/หรือ สร้างรหัสผ่านสำหรับโหลด
//
//   npm run manage
//   npm run manage -- --setup     (เปลี่ยน server)
//
// แสดงคำสั่งที่สร้างให้ดูก่อน แล้วถามว่าจะรันเลยไหม (ตอบ n = copy คำสั่งไปรันเองได้)
// server เป็นเครื่องนี้ หรือเครื่องอื่นผ่าน SSH ก็ได้ ค่าที่ตั้งเก็บใน .server.json (ไม่ขึ้น git)

import { spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, join, resolve } from 'node:path'
import { createInterface } from 'node:readline'
import { parseArgs } from 'node:util'
import { CHANNEL_LABELS, VERSION_PATTERN, fail, mb, root } from './lib/common.mjs'

const { values: options } = parseArgs({ options: { setup: { type: 'boolean' } } })
const configPath = join(root, '.server.json')

// ---------- ถามคำถาม ----------

const rl = createInterface({ input: process.stdin, output: process.stdout })
const lines = rl[Symbol.asyncIterator]()

async function readLine(prompt) {
  rl.setPrompt(prompt)
  rl.prompt()
  const { value, done } = await lines.next()
  if (done) {
    console.log('\n\nCancelled. Nothing was changed.\n')
    process.exit(0)
  }
  return value.trim()
}

// check คืนข้อความ error หรือ null ถ้าใช้ได้
async function ask(question, { fallback = '', check = () => null } = {}) {
  for (;;) {
    const answer = (await readLine(`${question}${fallback ? ` [${fallback}]` : ''}: `)) || fallback
    const problem = check(answer)
    if (!problem) return answer
    console.log(`  ✗ ${problem}`)
  }
}

async function choose(question, choices) {
  console.log(`\n${question}`)
  choices.forEach(([, label], i) => console.log(`  ${i + 1}) ${label}`))
  const answer = await ask('Choose', {
    check: (x) => (/^\d+$/.test(x) && choices[x - 1] ? null : `Type a number from 1 to ${choices.length}`),
  })
  return choices[answer - 1][0]
}

// ---------- ตั้งค่า server ----------

const HOST = /^[A-Za-z0-9_][A-Za-z0-9._@-]*$/
const DIR = /^\/[A-Za-z0-9._/-]+$/

async function setupServer() {
  const where = await choose('Where does the download website run?', [
    ['local', 'On this computer'],
    ['ssh', 'On another server, over SSH'],
  ])
  const config = { ssh: null, dir: null }
  if (where === 'ssh') {
    config.ssh = await ask('SSH address (user@host)', {
      check: (x) => (HOST.test(x) ? null : 'Use user@host, or a name from ~/.ssh/config'),
    })
    config.dir = await ask('Project folder on the server', {
      fallback: '/opt/cs-app',
      check: (x) => (DIR.test(x) ? null : 'Use a full path without spaces, e.g. /opt/cs-app'),
    })
  }
  writeFileSync(configPath, `${JSON.stringify(config, null, 2)}\n`)
  return config
}

function loadServer() {
  if (options.setup || !existsSync(configPath)) return null
  const config = JSON.parse(readFileSync(configPath, 'utf8'))
  if (config.ssh && !(HOST.test(config.ssh) && DIR.test(config.dir))) {
    fail('.server.json is not valid. Run: npm run manage -- --setup')
  }
  return config
}

// ---------- คำถามของแต่ละงาน ----------

// ลากไฟล์มาวางใน Terminal จะได้ path ที่มี \ หรือเครื่องหมายคำพูด
function cleanPath(value) {
  let path = value
  if (/^(['"]).*\1$/.test(path)) path = path.slice(1, -1)
  else if (process.platform !== 'win32') path = path.replace(/\\(.)/g, '$1')
  return resolve(path.replace(/^~(?=[\\/])/, homedir()))
}

async function askRelease() {
  console.log('')
  const file = cleanPath(
    await ask('APK file (drag it into this window)', {
      check: (x) => {
        if (!x) return 'Choose an .apk file'
        const path = cleanPath(x)
        if (!/\.apk$/i.test(path)) return 'The file must be an .apk'
        return existsSync(path) && statSync(path).isFile() ? null : `File not found: ${path}`
      },
    }),
  )
  console.log(`  ${basename(file)} (${mb(statSync(file).size)})`)

  const channel = await choose('Which channel?', Object.entries(CHANNEL_LABELS))
  console.log('')
  const version = await ask('Version', {
    fallback: /\d+\.\d+\.\d+/.exec(basename(file))?.[0],
    check: (x) => (VERSION_PATTERN.test(x) ? null : 'Use letters, numbers and . - + _ only, e.g. 1.2.0'),
  })

  console.log('\nWhat’s new? One item per line. Press Enter on an empty line to finish.')
  const notes = []
  for (;;) {
    const note = (await readLine('  - ')).replace(/^[-*•]\s*/, '')
    if (!note) break
    notes.push(note)
  }
  return { file, channel, version, notes }
}

async function askPassword(releaseChannel) {
  const channel =
    releaseChannel ??
    (await choose('What can this password download?', [...Object.entries(CHANNEL_LABELS), ['all', 'Both']]))
  console.log('')
  const label = await ask('Who is the password for? (e.g. QA team)', { check: (x) => (x ? null : 'Type a name') })
  const days = await ask('Expires after how many days? (Enter = never)', {
    check: (x) => (!x || (/^\d+$/.test(x) && x >= 1 && x <= 3650) ? null : 'Type a number from 1 to 3650'),
  })
  return { channel, label, days }
}

// ---------- สร้างคำสั่ง ----------

const releaseArgs = (file, { channel, version, notes }) => [
  'scripts/add-release.mjs',
  file,
  `--channel=${channel}`,
  `--version=${version}`,
  ...notes.map((x) => `--notes=${x}`),
  '--internal',
]

const passwordArgs = ({ channel, label, days }) => [
  'scripts/password.mjs',
  `--channel=${channel}`,
  `--label=${label}`,
  ...(days ? [`--days=${days}`] : []),
]

const quote = (x) => (/^[A-Za-z0-9_./:=@%+,-]+$/.test(x) ? x : `'${x.replaceAll("'", "'\\''")}'`)
const shell = (args) => args.map(quote).join(' ')

function buildCommands(server, release, password) {
  if (!server.ssh) {
    return [
      release && ['node', ...releaseArgs(release.file, release)],
      password && ['node', ...passwordArgs(password)],
    ].filter(Boolean)
  }

  // ส่งไฟล์ไปวางชั่วคราวในโฟลเดอร์โปรเจกต์ แล้วรัน script บน server และลบไฟล์ชั่วคราว
  const commands = []
  const steps = [`cd ${quote(server.dir)}`]
  if (release) {
    const upload = `upload-${randomBytes(4).toString('hex')}.apk`
    commands.push(['scp', release.file, `${server.ssh}:${server.dir}/${upload}`])
    steps.push(`(${shell(['node', ...releaseArgs(upload, release)])}; code=$?; rm -f ${upload}; exit $code)`)
  }
  if (password) steps.push(shell(['node', ...passwordArgs(password)]))
  // bash -l: ให้เจอ node ที่ตั้ง PATH ไว้ใน profile
  commands.push(['ssh', server.ssh, `bash -lc ${quote(steps.join(' && '))}`])
  return commands
}

// ---------- เริ่ม ----------

const server = loadServer() ?? (await setupServer())
console.log(`\nServer: ${server.ssh ? `${server.ssh}:${server.dir}` : 'this computer'}  (change: npm run manage -- --setup)`)

const task = await choose('What do you want to do?', [
  ['both', 'Upload an APK and create a password'],
  ['release', 'Upload an APK'],
  ['password', 'Create a password'],
])
const release = task === 'password' ? null : await askRelease()
const password = task === 'release' ? null : await askPassword(release?.channel)
const commands = buildCommands(server, release, password)

console.log('\nCommands:\n')
for (const command of commands) console.log(`  ${shell(command)}\n`)

const answer = await readLine('Run now? (y/N) ')
rl.close()
if (!/^y(es)?$/i.test(answer)) {
  console.log('\nNothing was run. Copy the commands above to run them yourself in the project folder.\n')
  process.exit(0)
}

for (const [command, ...args] of commands) {
  const result = spawnSync(command, args, { cwd: root, stdio: 'inherit' })
  if (result.error) fail(result.error.code === 'ENOENT' ? `"${command}" is not installed` : result.error.message)
  if (result.status !== 0) fail(`Stopped: "${command}" failed. See the message above.`)
}
