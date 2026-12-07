# my-images-data

个人图库（仅本地备份，勿再分发）。当前集合：

## rexxar-costume — 巴卡虾卡 @rexxarbpk 衣装更新

- 来源：https://x.com/rexxarbpk
- 素材：原推文附带的服装展示图，按推文分组
- 目录约定：
  - `img/<ID>.webp` —— 原尺寸（长边约 1792，webp q82）
  - `thumbs/<ID>.webp` —— 480 宽缩略图
  - `index.json` —— 条目索引（ID、所属推文、日期、尺寸、字节数、sha256）
- ID 规则：`REX-0001` 起顺序编号，同一推文的图 `order` 字段为 `n/总数`

Easy Gallery 的创意工坊通过 `index.json` 取元数据；图片地址由 `WORKSHOP_IMAGE_BASE` 拼接。
