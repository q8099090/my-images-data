# my-images-data

个人图库数据仓库 —— 图片 + 索引 + 导入工具。**仅本地个人备份，禁止再分发。**

## 目录

```
img/<ID>.webp        原尺寸（webp q82，长边通常 ~1792）
thumbs/<ID>.webp     480 宽缩略图
index.json           条目索引：id / 所属推文 / 日期 / 序号 / 尺寸 / 字节 / sha256
tools/build-lib.mjs  导入工具：素材 → webp + 缩略图 + 索引增量更新
```

## 集合

| collection | 说明 | 来源 |
|---|---|---|
| `rexxar-costume` | 巴卡虾卡 @rexxarbpk 的「衣装更新」系列，56 张 | https://x.com/rexxarbpk |

## 加图流程

```bash
npm i                              # 首次：装 sharp
node tools/build-lib.mjs <素材目录>  # 默认读 %USERPROFILE%\Desktop\rexxarbpk-衣装更新
git add -A && git commit -m "add: ..." && git push
```

- 素材命名：`<推文id>_<序号>.jpg`（也认 png / webp），同一推文的图按序号排序
- **幂等**：已导入的（按 `推文id + 序号` 判重）会跳过，重复跑不会产生重复条目
- 新条目自动续编号（`REX-0057`…），日期由推文 snowflake id 解出，不靠手填
- `--dry` 只看计划不动盘；`--rebuild` 忽略已有索引全部重做
- 可选环境变量：`IMAGE_SRC`（默认素材目录）、`COLLECTION`、`ID_PREFIX`

## 在 Easy Gallery 里使用

创意工坊（服装 tab）通过 `index.json` 取元数据，图片地址拼成：

```
https://raw.githubusercontent.com/q8099090/my-images-data/main/img/<ID>.webp
```

项目侧同步命令（不复制图片，只更新元数据）：

```bash
node scripts/import-rexxar-outfits.mjs --no-local
```

渲染层候选链：`raw.githubusercontent.com` → `cdn.jsdelivr.net` → 随包副本（`public/workshop/`，默认不存在）。
