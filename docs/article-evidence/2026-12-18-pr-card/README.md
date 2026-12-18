# 文章素材：Grok Bot 的 PR 卡片能看什么？

- 文章编号：049
- slug：`grok-bot-github-pr-preview-card`
- 分类：产品动态（`product-updates`）
- 正文：`article.md`
- 当前状态：已写入 `src/content/articles.ts`，按用户要求设置为隐藏（`enabled: false`），不会进入已发布文章列表。
- 操作记录：本机 Grok Bot 客户端版本为 1.11.3。粘贴公开 GitHub PR 链接后，客户端未渲染 PR 卡片；Bot 返回了文字字段摘要。截图只记录该次旧版本操作，不代表 1.12.1 卡片效果。
- 范围：本次只读取公开 PR 信息，没有进行代码评审、评论或仓库修改。
- 图片：封面是主题示意图，操作截图来自本机客户端。两张 WebP 均上传到当前分支配置的 Picode CDN，并检查了状态码、MIME 类型和内容哈希。
- 项目不保留图片本地副本；图片地址和验证信息见 `assets.json`。
