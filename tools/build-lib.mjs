/**
 * tools/build-lib.mjs —— 图库导入工具：原始素材 → webp 原图 + 缩略图 + 索引增量更新。
 *
 * 约定
 *   素材命名   <推文id>_<序号>.jpg（png/webp 也认）
 *   产物       img/<ID>.webp      原尺寸 webp q82
 *              thumbs/<ID>.webp   480 宽缩略图
 *              index.json         条目索引（增量合并，已有 ID 不重做）
 *
 * 用法
 *   npm i                                  # 第一次：装 sharp
 *   node tools/build-lib.mjs [素材目录]     # 默认 %USERPROFILE%\Desktop\rexxarbpk-衣装更新
 *   node tools/build-lib.mjs --rebuild      # 忽略已有索引，全部重做
 *   node tools/build-lib.mjs --dry          # 只打印将要做什么
 *
 * 幂等：同一张素材重复跑不会产生新条目；新素材自动续编号（REX-0057…）。
 */
import fs from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import crypto from 'node:crypto'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const sharp = require('sharp')

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const argv = process.argv.slice(2)
const flags = new Set(argv.filter((a) => a.startsWith('--')))
const srcArg = argv.find((a) => !a.startsWith('--'))
const SRC = path.resolve(srcArg || process.env.IMAGE_SRC || path.join(os.homedir(), 'Desktop', 'rexxarbpk-衣装更新'))
const COLLECTION = process.env.COLLECTION || 'rexxar-costume'
const PREFIX = process.env.ID_PREFIX || 'REX-'

const imgDir = path.join(repoRoot, 'img')
const thumbDir = path.join(repoRoot, 'thumbs')
const indexPath = path.join(repoRoot, 'index.json')

const dry = flags.has('--dry')
const rebuild = flags.has('--rebuild')

await fs.mkdir(imgDir, { recursive: true })
await fs.mkdir(thumbDir, { recursive: true })

/** 已有索引 */
let index = { collection: COLLECTION, source: '', items: [] }
try {
  index = JSON.parse(await fs.readFile(indexPath, 'utf8'))
  if (rebuild) index.items = []
} catch {
  /* 首次运行没有 index.json */
}

const byKey = new Map(index.items.map((it) => [`${it.group}:${it.order}`, it]))
const nextSeq = () => {
  const used = index.items
    .map((it) => Number(String(it.id).replace(PREFIX, '')))
    .filter((n) => Number.isFinite(n))
  return (used.length ? Math.max(...used) : 0) + 1
}

const files = (await fs.readdir(SRC)).filter((f) => /\.(jpe?g|png|webp)$/i.test(f))
const groups = new Map()
for (const f of files) {
  const m = f.match(/^(\d+)_(\d+)\.(jpe?g|png|webp)$/i)
  if (!m) continue
  if (!groups.has(m[1])) groups.set(m[1], [])
  groups.get(m[1]).push({ file: f, n: Number(m[2]) })
}
const tids = [...groups.keys()].sort((a, b) => Number(b) - Number(a))
const tweetDate = (id) =>
  new Date(Number(BigInt(id) >> 22n) + 1288834974657 + 8 * 3600_000).toISOString().slice(0, 10)

let added = 0
let skipped = 0
for (const tid of tids) {
  const list = groups.get(tid).sort((a, b) => a.n - b.n)
  for (const item of list) {
    const order = `${item.n}/${list.length}`
    const key = `${tid}:${order}`
    if (byKey.has(key)) {
      skipped += 1
      continue
    }
    const id = `${PREFIX}${String(nextSeq() + added).padStart(4, '0')}`
    const srcPath = path.join(SRC, item.file)
    const imgOut = path.join(imgDir, `${id}.webp`)
    const thumbOut = path.join(thumbDir, `${id}.webp`)

    if (dry) {
      console.log(`[dry] ${item.file} → ${id}`)
      added += 1
      continue
    }

    const meta = await sharp(srcPath).webp({ quality: 82, effort: 5 }).toFile(imgOut)
    await sharp(srcPath).resize({ width: 480, withoutEnlargement: true }).webp({ quality: 78 }).toFile(thumbOut)
    const buf = await fs.readFile(imgOut)

    index.items.push({
      id,
      file: `img/${id}.webp`,
      thumb: `thumbs/${id}.webp`,
      group: tid,
      order,
      date: tweetDate(tid),
      source: `https://x.com/rexxarbpk/status/${tid}`,
      width: meta.width,
      height: meta.height,
      bytes: buf.length,
      sha256: crypto.createHash('sha256').update(buf).digest('hex'),
    })
    added += 1
  }
}

index.items.sort((a, b) => (a.date === b.date ? Number(a.id.slice(-4)) - Number(b.id.slice(-4)) : a.date < b.date ? 1 : -1))
index.collection = COLLECTION
index.count = index.items.length
index.updatedAt = new Date().toISOString()

if (!dry) await fs.writeFile(indexPath, JSON.stringify(index, null, 2))

const totalBytes = index.items.reduce((s, it) => s + (it.bytes || 0), 0)
console.log(`素材 ${files.length} 张 / 推文 ${tids.length} 组`)
console.log(`新增 ${added}，已存在跳过 ${skipped}，索引共 ${index.items.length} 条`)
console.log(`img 合计 ${(totalBytes / 1048576).toFixed(1)} MB${dry ? '（dry-run，未写盘）' : ''}`)
