// Poke the SAME held browser via its CDP endpoint using vision-kit's playwright:
// reload, wait for React, dump DOM proof, save a screenshot artifact.
// Usage: bun run scripts/kit-poke.mjs
'use strict'

const path = require('node:path')
const pwPath = path.resolve(__dirname, '../modules/vision-kit/node_modules/playwright-core/index.js')
const { chromium } = require(pwPath)

;(async () => {
  const browser = await chromium.connectOverCDP('http://127.0.0.1:9222')
  const pages = browser.contexts().flatMap(c => c.pages())
  const page = pages.find(p => p.url().includes('localhost:3000')) || pages[0]
  console.log('attached to same window:', page.url())

  await page.goto('http://localhost:3000/', { waitUntil: 'networkidle' })
  await page.waitForSelector('#root div', { timeout: 10000 })

  const proof = await page.evaluate(() => ({
    rootChildren: document.querySelector('#root')?.children.length ?? 0,
    heading: document.querySelector('h1')?.textContent ?? null,
    vibePlaceholder: document.querySelector('.vibe-bar input')?.placeholder ?? null,
    bubbles: document.querySelectorAll('.bubble').length,
  }))
  console.log('DOM proof:', JSON.stringify(proof))

  await page.screenshot({ path: path.resolve(__dirname, '../web/artifacts/serum-head-kit.png'), fullPage: true })
  console.log('shot → web/artifacts/serum-head-kit.png')
  await browser.close()
})().catch(err => {
  console.error('kit poke failed:', err.message)
  process.exit(1)
})