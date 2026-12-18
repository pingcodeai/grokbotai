# Grok Bot 能生成并发布网页应用吗？App secrets 怎么设置？

可以。你可以在 Grok Bot 对话里描述要做的网页应用，由 Grok Bot 把构建工作交给 Grok Build 的 Cloud Agent。Agent 准备好后，会出现预览和发布入口；选择发布、设置访问地址并通过安全检查后，应用才会上线。你不必把 API key 贴进聊天，也不该把它写进网页代码。

使用前先确认账户有 Grok Build Cloud Agent 权限。官方 Apps 文档将 Apps 列为所有具备该权限的付费计划可用功能；团队或企业工作区还可能受管理员的发布和公开访问设置约束。

这里有两个容易混淆的点：Bot 可以帮你生成网页，但生成结果不等于已经公开上线；`App secrets` 是应用连接外部服务时使用的凭据，也不是访问受保护应用的密码。下面用一次实际生成的待办清单演示网页效果，再按官方文档说明发布和密钥管理。

## 这次让 Grok Bot 做了什么

我在 Grok Bot 里要求它做一个简单的“今日工作清单”：列出三项示例任务，支持勾选，显示已完成数量和进度条，并适配手机屏幕。它通过 Grok Build Cloud Agent 建立了私有草稿项目，随后给出可预览的页面。任务名称是虚构示例，没有接入外部 API，也不需要真实密钥。

![Grok Bot 对话记录：Cloud Agent 生成待办清单，并说明 App secrets 的用途](https://cdn.pingcode.ai/site/gb/article-images/2026-12-17/grok-bot-build-publish-web-app-app-secrets/01-process.webp?v=679cad27ab6e)

对话中的流程说明提到 Cloud Agent 在私有草稿仓库里创建页面，并在 Agent 环境中预览。本次没有公开发布应用、设置公开访问权限或创建真实密钥；因此下面的操作截图只能说明生成和预览结果，不能当作应用已上线或密钥已配置的证明。

## 先看生成效果

桌面预览中，三项任务、完成数和进度条都显示在同一页。勾选任务后，进度会跟着变化。

![待办清单网页的桌面预览，初始进度为 0/3](https://cdn.pingcode.ai/site/gb/article-images/2026-12-17/grok-bot-build-publish-web-app-app-secrets/02-desktop.webp?v=9de777f72499)

在手机宽度下，标题、进度和任务卡片仍按单列排列，没有横向溢出。

![待办清单网页的手机预览](https://cdn.pingcode.ai/site/gb/article-images/2026-12-17/grok-bot-build-publish-web-app-app-secrets/03-mobile.webp?v=a36112c2d917)

再勾选其中两项，页面显示 2/3，进度条同步填充。这个状态变化是对页面交互的实际检查，不只是静态设计稿。

![勾选两项后的待办清单，完成进度为 2/3](https://cdn.pingcode.ai/site/gb/article-images/2026-12-17/grok-bot-build-publish-web-app-app-secrets/04-progress.webp?v=76486fd8517c)

这次产物适合当作一个轻量清单页面。它没有账号、数据库或外部服务，所以不需要 App secrets。若目标是多人提交、跨设备保存，或读取第三方 API，再把这些要求写进需求，并在构建过程中处理相应的身份验证、数据存储和密钥。

## 从对话生成到正式发布

Grok Bot Apps 的官方流程是：在对话里明确要求构建应用，说明页面用途、主要交互和访问对象；Cloud Agent 完成后先预览，确认效果再点发布。发布时选择应用 URL，Grok Build 会运行安全检查。检查通过才会生成可用链接；发现问题时，需要先修复再重新发布。没有点击发布，应用不会上线。

可以从新建项目开始，也可以让 Agent 部署已有的 GitHub 仓库。需要实时网页工具、自己的 URL、数据库或自定义后端时，适合做成 App；只想把报告或追踪表留在 Bot 的 Library 里，通常做成 Page 就够了。

构建前可以这样描述需求：

~~~text
请为我构建一个今日工作清单网页应用，先完成并给我预览，不要直接发布。

页面包含三项示例任务，每项可以勾选；顶部显示已完成数量和进度条。请适配桌面和手机。
这只是单用户演示，不需要登录、数据库或外部 API。请在预览中检查勾选状态和 0/3、1/3、2/3、3/3 的进度变化，并告诉我发布前还需要确认什么。
~~~

先写清楚“谁会用”“信息是否需要保存”“是否要接外部服务”，Agent 才能判断要不要加登录、数据库和密钥。预览满意后再发布；若页面会对外开放，还要检查其中是否包含内部资料或不该公开的数据。

## App secrets 是什么，在哪里设置

App secrets 是应用运行时连接你自己的服务或第三方系统时需要的凭据，例如数据仓库或 API 的密钥。构建过程中，Bot 会提示应用需要哪些 secrets；官方说明 Bot 不会看到这些密钥的实际值。

如果应用已经发布，可以在 Grok Build 的 Apps dashboard 打开对应应用，进入 **Secrets**，点击 **Add secret**，把已保存的 secret 授权给该应用。添加后会立即启动一次新的部署。团队通常由管理员在 Apps dashboard 管理团队 secrets；个人 secret 能否创建取决于账户提供的权限。

不要把 key 粘进普通对话、网页源代码或仓库文件。官方发布检查会阻止写在应用文件里的 API key 和访问令牌；`.env` 文件与 source map 也不会随应用发布。安全检查能拦截一类常见问题，但应用对外开放前仍要自己检查访问范围和数据处理方式。

还要分清两种“密码”：`App secrets` 是应用连接外部服务的凭据；受密码保护的公开应用可能会生成一个访问密码，让访客打开页面。这个访问密码不是 API key，也不应填进应用代码。

## 发布前检查这几项

- 先用预览确认手机和桌面布局、按钮状态、空数据和错误提示。
- 检查应用是否真的需要数据库、登录或第三方 API；不需要就别创建密钥。
- 逐项确认应用的访问范围。团队或企业账户默认关闭公开应用，是否能公开由管理员设置控制。
- 只给可信的人 Editor 权限。官方说明，Editor 可以修改应用代码并重新发布，代码可能使用该应用可访问的 secrets。
- 发布成功后再用目标访问身份打开链接，确认访客能看到的内容和权限符合预期。

Grok Bot 能把一句需求变成可预览的网页应用，也能协助发布；但是否上线、谁能访问、应用需要哪些数据权限，都应该在预览和发布步骤里由你确认。这次待办清单只验证了生成与交互预览，没有验证公开发布或真实密钥接入。

### 官方资料

- [Grok Bot Apps：构建、预览、发布和 secrets](https://docs.grok.com/grok-bot/apps)
- [Grok Bot 1.11.3 更新日志：Apps、Publish 卡片与 App secrets 卡片（2026 年 12 月 14 日）](https://grok.com/product/bot/changelog)
- [Grok Bot Vault：保存凭据及其可见范围](https://docs.grok.com/grok-bot/vault)
