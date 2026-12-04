# 图片上传约定

- 图片统一上传到 Cloudflare R2 的 `pingcode` 存储桶。
- 公开域名为 `https://cdn.pingcode.ai`，本站对象统一放在 `site/gb/` 前缀下。
- 本地编辑器从项目根目录未纳入版本控制的 `prod_cf.txt` 读取配置；不要退回旧的 docs 存储桶。
- 通用配置位于 `/Users/zfty/git_project/blog_web/pingcode_blog_web/cf.txt`，现已与线上配置同步。密钥不得写进源码、文章或报告。
- 上传前压缩图片，上传后使用博客 Referer 检查图片响应及内容哈希；CDN 有防盗链限制，裸请求可能返回 403。
- 文章和图片清单使用 CDN 地址，不保留项目内图片副本。已有资源按映射迁移，勿重复拼接 site/gb。
