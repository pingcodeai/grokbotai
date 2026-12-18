# 文章素材：Grok Bot 网页应用与 App secrets

- 标题：Grok Bot 能生成并发布网页应用吗？App secrets 怎么设置？
- 预定 slug：`grok-bot-build-publish-web-app-app-secrets`
- 预定分类：场景实战（`bot-practice`）
- 文章编号：`047`
- 正文：`article.md`
- 截图：`assets/`
- 真实操作：Grok Bot 通过 Grok Build Cloud Agent 生成待办清单页面，并预览桌面、手机和 2/3 完成状态。
- 未验证：公开发布、公开访问权限、真实 App secret 创建或接入。
- 当前状态：文章已接入 `src/content/articles.ts`（编号 047）；四张 WebP 已上传到本分支 `cf_prod.txt` 指定的 Pingcode R2，并通过 CDN 内容哈希验证。
- 上传目标：`pingcode` 桶，公开域名 `https://cdn.pingcode.ai`，对象前缀 `site/gb/article-images/2026-12-17/grok-bot-build-publish-web-app-app-secrets/`。
- 图片地址已写入文章正文、封面字段和 `assets.json`；上传时使用站点 Referer 验证，四张图片均返回 `200 image/webp`。
- 2026-12-18：封面替换为用户提供的深色 WebP，上传到同一 Picode R2，CDN 返回 `200 image/webp`，SHA-256 为 `790f80dec0633f5da2543ff89855aa908f6c2df28a8dcce2d904759cfbb48ab8`。
- CDN 已确认后，项目不再保留 `assets/` 与 `public/images/grok-bot-build-publish-web-app-app-secrets/` 的本地副本。
