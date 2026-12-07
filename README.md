# my-images-data

个人图库数据仓库 —— 图片 + 索引 + 导入工具。

> **给 AI 代理的操作手册。** 人和模型都只读这一份就够，不需要再去翻别的文档。
> 仓库性质：个人本地备份。图片版权不属于本仓库，**禁止再分发**。

---

## 0. 一句话认知

这是「图库本体」，只存数据和图。Easy Gallery（UI 项目）**不存图**，只存索引，运行时从这里取图。

```
my-images-data  ──index.json──▶  easy-gallery/src/data/workshop/outfits.json
      (图+元数据)                        (只存元数据, 图片走 raw 直链)
```

---

## 1. 目录与数据结构

```
img/<ID>.webp        原尺寸图，webp q82，长边通常 ~1792
thumbs/<ID>.webp     480 宽缩略图，webp q78
index.json           条目索引（唯一事实来源）
tools/build-lib.mjs  导入工具：素材图 → webp + 缩略图 + 索引增量更新
```

`index.json` 结构：

```jsonc
{
  "collection": "rexxar-costume",
  "source": "",                 // 来源站点（可选）
  "license": "仅本地个人备份，禁止再分发",
  "updatedAt": "2026-12-07T...", // 工具自动写
  "count": 56,
  "items": [
    {
      "id": "REX-0001",        // 全仓库唯一，格式 <PREFIX><4位序号>
      "file": "img/REX-0001.webp",
      "thumb": "thumbs/REX-0001.webp",
      "group": "2129731150172283060",  // 所属推文 id（分组用）
      "order": "1/6",                  // 该分组内第几张 / 共几张
      "date": "2026-12-07",            // 由推文 snowflake id 反解，勿手填
      "source": "https://x.com/rexxarbpk/status/2129731150172283060",
      "width": 1008, "height": 1792,
      "bytes": 40236,
      "sha256": "…"                    // img 文件内容哈希，去重/校验用
    }
  ]
}
```

### 当前集合

| collection | 内容 | 数量 | 来源 |
|---|---|---|---|
| `rexxar-costume` | 巴卡虾卡 @rexxarbpk「衣装更新」系列 | 56 | https://x.com/rexxarbpk |

---

## 2. 加新图（标准流程）

素材命名规则：`<推文id>_<序号>.jpg`（也认 `.png` / `.webp`），同一推文的图按序号排序。
默认素材目录：`%USERPROFILE%\Desktop\rexxarbpk-衣装更新`，也可用参数或 `IMAGE_SRC` 覆盖。

```powershell
cd E:\my-images-data

# 首次或换机器才需要
npm i

# 1) 先看计划（不动盘）
node tools/build-lib.mjs --dry

# 2) 正式导入
node tools/build-lib.mjs

# 3) 提交并推送（本机必须先开代理，见 §5）
git add -A
git commit -m "add: <来源> <数量> 张"
git push

# 4) 让 Easy Gallery 的索引跟上（不复制图片）
cd E:\easy-gallery
node scripts/import-rexxar-outfits.mjs --no-local
```

### 工具参数

| 参数 / 环境变量 | 作用 |
|---|---|
| `[素材目录]` 或 `IMAGE_SRC` | 素材来源目录 |
| `--dry` | 只打印计划，不写盘 |
| `--rebuild` | 忽略已有索引，全部重做 |
| `COLLECTION` | 覆盖 `collection` 字段（默认 `rexxar-costume`） |
| `ID_PREFIX` | 覆盖 ID 前缀（默认 `REX-`） |

---

## 3. 必须遵守的约束（改坏了会出问题）

1. **ID 一旦发出就不要再改。** Easy Gallery 的 `outfits.json` 靠 `id` 关联；改名等于丢条目。
2. **不要手改 `index.json` 的 `id` / `date` / `sha256`。** 用工具生成。
3. **幂等性**：按 `group + order` 判重。同一批素材重复导入不会产生重复条目——放心重跑。
4. **保持 webp + q82 / 缩略图 480 宽**。图片格式或尺寸一改，图库体积和加载速度会失控。
5. **不要删 `img/` 下的文件**，除非同时在 `index.json` 里删掉对应条目。
6. **仓库必须保持 public**。私有仓库时 `raw.githubusercontent.com` 对匿名请求返回 404，Easy Gallery 会全破图。
7. `node_modules/` 已在 `.gitignore`，不要提交。

---

## 4. Easy Gallery 如何取图

图片地址由 Easy Gallery 侧拼接，本仓库只需保证目录结构不漂移：

```
https://raw.githubusercontent.com/q8099090/my-images-data/main/img/<ID>.webp
```

渲染层候选链（`src/core/workshop/workshopImages.ts`）：

1. `raw.githubusercontent.com` —— 首选
2. `cdn.jsdelivr.net/gh/q8099090/my-images-data@main/img/<ID>.webp` —— raw 被墙或超时时的兜底
3. `/workshop/rexxar/<ID>.webp` —— 随包副本（默认已删除，仅离线应急）

验证可达性（浏览器控制台或任意能出网的环境）：

```js
fetch('https://raw.githubusercontent.com/q8099090/my-images-data/main/img/REX-0001.webp').then(r => r.status)  // 期望 200
fetch('https://cdn.jsdelivr.net/gh/q8099090/my-images-data@main/img/REX-0001.webp').then(r => r.status)          // 期望 200
```

> **注意**：raw 会缓存 404。仓库刚从私有转公开时，浏览器可能仍拿缓存的 404，用无缓存重载（Ctrl+F5）或带随机 query 再看。

---

## 5. 本机环境备忘（Windows，易踩坑）

| 项 | 值 / 说明 |
|---|---|
| 仓库本地路径 | `E:\my-images-data` |
| Easy Gallery 路径 | `E:\easy-gallery` |
| git 需要代理 | `127.0.0.1:7890`（Clash）。已配置 `http.https://github.com.proxy`，**代理没开就会 `Connection was reset`** |
| git 凭据助手 | `E:/软件/Git/mingw64/bin/git-credential-manager.exe`（GCM 2.7.3，已修好原来的坏路径） |
| 代理未开时的备选 | SSH over 443：`ssh -T -p 443 git@ssh.github.com`，remote 换成 `git@github.com:q8099090/my-images-data.git` |
| 图片转换依赖 | `sharp`（devDependency，`npm i` 安装；`node_modules` 不入库） |

---

## 6. 故障排查

| 现象 | 原因 / 处理 |
|---|---|
| `git push` 报 `Recv failure: Connection was reset` | 代理没开。开 Clash，或确认 `git config --get http.https://github.com.proxy` 是 `http://127.0.0.1:7890` |
| push 时反复要账号密码 | 凭据助手路径失效，重设 `git config --global credential.helper "E:/软件/Git/mingw64/bin/git-credential-manager.exe"` |
| 网页里图全是 404 / 转圈 | 仓库被改为 private；或浏览器缓存了旧的 404（无缓存重载） |
| `node tools/build-lib.mjs` 报 `Cannot find module 'sharp'` | 在仓库根目录跑 `npm i` |
| 导入后数量没变 | 素材命名不符合 `<推文id>_<序号>.jpg`，或该 `group+order` 已存在（幂等跳过，属正常） |
| 工坊里看不到新图 | 漏跑第 4 步 `node scripts/import-rexxar-outfits.mjs --no-local` |
