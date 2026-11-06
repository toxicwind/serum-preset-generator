// Live headed browser attached to the serum head, framed to the real screen.
// Stays OPEN until killed — the window is the demo; HMR keeps it live.
// Usage: bun run scripts/headed-browser.cjs [url]
'use strict'

const path = require('node:path')
const { execFileSync } = require('node:child_process')
const browserlessPkg = path.resolve(__dirname, '../modules/browserless/packages/browserless/src/index.js')
const createBrowserless = require(browserlessPkg)

const URL = process.argv[2] || 'http://localhost:3000/'
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const shotPath = path.resolve(__dirname, '../web/artifacts/serum-head-live.png')

function screenSize() {
  const file = path.resolve(__dirname, 'screen.ps1')
  const out = execFileSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', file], {
    encoding: 'utf8',
    timeout: 15000
  }).trim()
  const [, w, h] = out.match(/(\d+)x(\d+)/) || []
  if (!w || !h) return { width: 1440, height: 900 }
  // leave room for the OS chrome so the window fully fits
  return { width: Number(w), height: Math.max(600, Number(h) - 110) }
}

;(async () => {
  const { width, height } = screenSize()
  console.log(`framing window to ${width}x${height}`)
  const browserless = createBrowserless({
    executablePath: CHROME,
    headless: false,
    defaultViewport: { width, height },
    args: [`--window-size=${width},${height}`, '--window-position=0,0', '--remote-debugging-port=9222']
  })
  const ctx = await browserless.createContext()
  console.log('browser open →', URL)

  const page = await ctx.page()
  await page.goto(URL, { waitUntil: 'networkidle2' })
  console.log('page loaded:', await page.title(), '|', page.url())

  const shot = await ctx.screenshot(URL, {
    filename: shotPath,
    fullPage: true,
    waitUntil: 'networkidle2'
  })
  if (Buffer.isBuffer(shot)) {
    const fs = require('node:fs')
    fs.mkdirSync(path.dirname(shotPath), { recursive: true })
    fs.writeFileSync(shotPath, shot)
  }
  console.log('hero shot:', require('node:fs').statSync(shotPath).size, 'bytes →', shotPath)

  const alive = setInterval(async () => {
    try {
      await page.evaluate(() => document.title)
    } catch {
      clearInterval(alive)
      process.exit(0)
    }
  }, 15000)

  process.on('SIGINT', async () => {
    clearInterval(alive)
    await ctx.destroyContext().catch(() => {})
    await browserless.close().catch(() => {})
    process.exit(0)
  })
})().catch(err => {
  console.error('headed browser failed:', err)
  process.exit(1)
})