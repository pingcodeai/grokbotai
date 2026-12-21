import { fileURLToPath, URL } from 'node:url'
import { createHash, createHmac } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'


import { defineConfig, type UserConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueJsx from '@vitejs/plugin-vue-jsx'
import vueDevTools from 'vite-plugin-vue-devtools'
import { publishedArticles as articles, categories, isCategoryIndexable } from './src/content/articles.ts'

/** dev 与 preview 固定使用该端口。 */
const PORT = 8999
const SITE_ORIGIN = 'https://grokbotai.fun'
const includedRoutes = [
  '/',
  '/about/',
  '/bots/',
  ...categories.filter(({ id }) => id !== 'all').map(({ id }) => `/category/${id}/`),
  ...articles.map(({ slug }) => `/article/${slug}/`),
]
const latestArticleDate = articles.reduce(
  (latest, article) => (article.date > latest ? article.date : latest),
  '',
)

const escapeXml = (value: string) =>
  value.replace(/[<>&'"]/g, (character) => {
    const entities: Record<string, string> = {
      '<': '&lt;',
      '>': '&gt;',
      '&': '&amp;',
      "'": '&apos;',
      '"': '&quot;',
    }
    return entities[character]
  })

const readLocalR2Config = () => {
  const configPath = fileURLToPath(new URL('./cf_prod.txt', import.meta.url))
  if (!existsSync(configPath)) return null
  const values = Object.fromEntries(
    readFileSync(configPath, 'utf8')
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith('#'))
      .map((line) => {
        const separator = line.indexOf('=')
        const value = separator < 0 ? '' : line.slice(separator + 1).trim().replace(/^(['"])(.*)\1$/, '$2')
        return separator < 0 ? [line, ''] : [line.slice(0, separator).trim(), value]
      }),
  )
  const required = ['CF_R2_ACCESS_KEY', 'CF_R2_SECRET_KEY', 'CF_R2_ENDPOINT', 'CF_R2_BUCKET_NAME', 'CF_R2_DOMAIN_URL']
  return required.every((key) => values[key]) ? values : null
}

const sha256 = (value: string | Buffer) => createHash('sha256').update(value).digest('hex')
const hmac = (key: string | Buffer, value: string) => createHmac('sha256', key).update(value).digest()
const encodeObjectKey = (key: string) => key.split('/').map(encodeURIComponent).join('/')

const uploadToLocalR2 = async (body: Buffer, fileName: string, contentType: string) => {
  const config = readLocalR2Config()
  if (!config) throw new Error('cf_prod.txt 缺少 Cloudflare R2 配置')
  if (config.CF_R2_BUCKET_NAME !== 'pingcode' || new URL(config.CF_R2_DOMAIN_URL).origin !== 'https://cdn.pingcode.ai') {
    throw new Error('当前分支图片上传必须使用 pingcode 存储桶和 https://cdn.pingcode.ai')
  }
  const endpointValue = /^https?:\/\//.test(config.CF_R2_ENDPOINT)
    ? config.CF_R2_ENDPOINT
    : `https://${config.CF_R2_ENDPOINT}`
  const endpoint = new URL(endpointValue)
  const extension = fileName.match(/\.[a-zA-Z0-9]+$/)?.[0].toLowerCase() ?? '.png'
  const datePrefix = new Date().toISOString().slice(0, 10)
  const keyPrefix = (config.CF_R2_KEY_PREFIX || 'site/gb').replace(/^\/+|\/+$/g, '')
  const objectKey = `${keyPrefix}/article-images/${datePrefix}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}${extension}`
  const encodedPath = `/${encodeURIComponent(config.CF_R2_BUCKET_NAME)}/${encodeObjectKey(objectKey)}`
  const uploadUrl = new URL(encodedPath, endpoint)
  const now = new Date()
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '')
  const shortDate = amzDate.slice(0, 8)
  const bodyHash = sha256(body)
  const canonicalHeaders = `content-type:${contentType}\nhost:${uploadUrl.host}\nx-amz-content-sha256:${bodyHash}\nx-amz-date:${amzDate}\n`
  const signedHeaders = 'content-type;host;x-amz-content-sha256;x-amz-date'
  const canonicalRequest = ['PUT', uploadUrl.pathname, '', canonicalHeaders, signedHeaders, bodyHash].join('\n')
  const scope = `${shortDate}/auto/s3/aws4_request`
  const stringToSign = ['AWS4-HMAC-SHA256', amzDate, scope, sha256(canonicalRequest)].join('\n')
  const dateKey = hmac(`AWS4${config.CF_R2_SECRET_KEY}`, shortDate)
  const regionKey = hmac(dateKey, 'auto')
  const serviceKey = hmac(regionKey, 's3')
  const signingKey = hmac(serviceKey, 'aws4_request')
  const signature = createHmac('sha256', signingKey).update(stringToSign).digest('hex')
  const authorization = `AWS4-HMAC-SHA256 Credential=${config.CF_R2_ACCESS_KEY}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`
  const response = await fetch(uploadUrl, {
    method: 'PUT',
    headers: {
      Authorization: authorization,
      'Content-Type': contentType,
      'x-amz-content-sha256': bodyHash,
      'x-amz-date': amzDate,
    },
    body,
  })
  if (!response.ok) throw new Error(`R2 上传失败（${response.status}）`)
  return `${config.CF_R2_DOMAIN_URL.replace(/\/$/, '')}/${objectKey}?v=${bodyHash.slice(0, 12)}`
}

const readRequestBody = (request: IncomingMessage) =>
  new Promise<Buffer>((resolve, reject) => {
    const chunks: Buffer[] = []
    let size = 0
    request.on('data', (chunk: Buffer) => {
      size += chunk.length
      if (size > 20 * 1024 * 1024) {
        reject(new Error('图片不能超过 20 MB'))
        request.destroy()
      } else chunks.push(chunk)
    })
    request.on('end', () => resolve(Buffer.concat(chunks)))
    request.on('error', reject)
  })

const localR2UploadPlugin = () => ({
  name: 'local-r2-image-upload',
  configureServer(server: { middlewares: { use: (handler: (request: IncomingMessage, response: ServerResponse, next: () => void) => void) => void } }) {
    server.middlewares.use(async (request, response, next) => {
      if (request.url !== '/api/local-r2-upload' || request.method !== 'POST') return next()
      try {
        const body = await readRequestBody(request)
        const encodedName = String(request.headers['x-file-name'] ?? 'pasted-image.png')
        const fileName = decodeURIComponent(encodedName)
        const contentType = String(request.headers['content-type'] ?? 'image/png')
        if (!contentType.startsWith('image/')) throw new Error('仅支持上传图片')
        const url = await uploadToLocalR2(body, fileName, contentType)
        response.statusCode = 200
        response.setHeader('Content-Type', 'application/json; charset=utf-8')
        response.end(JSON.stringify({ url }))
      } catch (error) {
        response.statusCode = 500
        response.setHeader('Content-Type', 'application/json; charset=utf-8')
        response.end(JSON.stringify({ error: error instanceof Error ? error.message : '上传失败' }))
      }
    })
  },
})

const previewStaticRoutesPlugin = () => {
  const legacyRoutes: Record<string, string> = {
    '/article/grok-bot-v1-0-1-meetings-teams-update/': '/article/grok-bot-meetings-teams/',
    '/category/prompt-lab/': '/category/getting-started/',
    '/category/grok-notes/': '/category/product-updates/',
  }

  return {
    name: 'preview-static-routes',
    configurePreviewServer(server: {
      middlewares: {
        use: (handler: (request: IncomingMessage, response: ServerResponse, next: () => void) => void) => void
      }
    }) {
      server.middlewares.use((request, _response, next) => {
        if (request.method !== 'GET' && request.method !== 'HEAD') return next()
        const url = new URL(request.url ?? '/', 'http://localhost')
        const route = legacyRoutes[url.pathname] ?? url.pathname
        if (!includedRoutes.includes(route) || route === '/') return next()
        url.pathname = `${route}index.html`
        request.url = `${url.pathname}${url.search}`
        next()
      })
    },
  }
}

const localArticleSavePlugin = () => ({
  name: 'local-article-save',
  configureServer(server: { middlewares: { use: (handler: (request: IncomingMessage, response: ServerResponse, next: () => void) => void) => void } }) {
    server.middlewares.use(async (request, response, next) => {
      if (request.url !== '/api/local-article-save') return next()
      const reply = (status: number, body: object) => {
        response.statusCode = status
        response.setHeader('Content-Type', 'application/json; charset=utf-8')
        response.setHeader('Cache-Control', 'no-store')
        response.end(JSON.stringify(body))
      }
      try {
        const path = fileURLToPath(new URL('./src/content/articles.ts', import.meta.url))
        const readCurrent = () => {
          const original = readFileSync(path, 'utf8')
          const start = original.indexOf('export const articles: Article[] = [')
          const end = original.indexOf('\nexport function findArticle(', start)
          if (start < 0 || end < 0) throw new Error('无法定位文章数据，文件没有改动')
          const current = JSON.parse(original.slice(start + 'export const articles: Article[] = '.length, end).trim()) as typeof articles
          return { original, start, end, current }
        }
        if (request.method === 'GET') return reply(200, { articles: readCurrent().current })
        if (request.method !== 'POST') return reply(405, { error: '不支持此操作' })
        const origin = request.headers.origin
        if (!origin || new URL(origin).host !== request.headers.host || request.headers['content-type']?.split(';')[0] !== 'application/json') {
          return reply(403, { error: '仅允许从本地文章工作台保存' })
        }
        const payload = JSON.parse((await readRequestBody(request)).toString('utf8')) as { article?: unknown; originalSlug?: string; base?: unknown }
        if (!payload || !payload.article || Array.isArray(payload)) throw new Error('请刷新编辑页后使用单篇保存')
        const { original, start, end, current } = readCurrent()
        const existingIndex = current.findIndex((entry) => entry.slug === payload.originalSlug)
        const existing = current[existingIndex]
        if (payload.originalSlug && (!existing || JSON.stringify(existing) !== JSON.stringify(payload.base))) {
          return reply(409, { error: '这篇文章已被其他窗口或项目文件修改，请先恢复项目文章，再重新编辑，避免覆盖新内容。' })
        }
        const usedSlugs = new Set<string>()
        const knownNumbers = new Map(current.map((article) => [article.slug, article.number]))
        const knownMetadata = new Map(current.map((article) => [article.slug, article]))
        let nextNumber = Math.max(0, ...current.map((article) => Number(article.number) || 0))
        const saved = [payload.article].map((item: unknown) => {
          if (!item || typeof item !== 'object') throw new Error('文章格式无效')
          const data = item as Record<string, unknown>
          const slug = String(data.slug ?? '').trim()
          if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || usedSlugs.has(slug)) throw new Error('文章 Slug 无效或重复：' + slug)
          usedSlugs.add(slug)
          if (current.some((entry, index) => entry.slug === slug && index !== existingIndex)) throw new Error('此 Slug 已被另一篇文章使用')
          const title = String(data.title ?? '').trim()
          const description = String(data.description ?? '').trim()
          const categoryId = String(data.categoryId ?? '')
          const category = categories.find((entry) => entry.id === categoryId && entry.id !== 'all')
          const date = String(data.date ?? '')
          const updatedDate = String(data.updatedDate ?? date)
          const readingTime = Number(data.readingTime)
          const markdown = data.markdown
          const image = String(data.image ?? '').trim()
          if (data.enabled !== undefined && typeof data.enabled !== 'boolean') throw new Error('文章显示状态无效')
          if (!title || !description || !category || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{4}-\d{2}-\d{2}$/.test(updatedDate) || !Number.isFinite(readingTime) || readingTime < 1 || typeof markdown !== 'string' || !markdown.trim()) throw new Error('请填写标题、摘要、分类、日期、更新日期、阅读时间和正文')
          if (image && !/^(https?:\/\/|\/(?!\/))/i.test(image)) throw new Error('封面图片必须使用 http、https 或站内绝对路径')
          return {
            slug,
            enabled: typeof data.enabled === 'boolean' ? data.enabled : existing?.enabled !== false,
            number: existing?.number ?? knownNumbers.get(slug) ?? String(++nextNumber).padStart(3, '0'),
            categoryId,
            category: category.label,
            title,
            description,
            date,
            updatedDate,
            displayDate: date.replace(/-/g, '.'),
            readingTime,
            ...(image ? { image } : {}),
            ...((existing ?? knownMetadata.get(slug))?.imageAlt ? { imageAlt: (existing ?? knownMetadata.get(slug))?.imageAlt } : {}),
            ...(data.format === 'markdown' || existing?.format === 'markdown' ? { format: 'markdown' as const } : {}),
            markdown,
          }
        })
        const savedArticle = saved[0]!
        if (existingIndex < 0) current.unshift(savedArticle)
        else current[existingIndex] = savedArticle
        const serialized = current.map((entry) => '  ' + JSON.stringify(entry, null, 2).replace(/\n/g, '\n  ')).join(',\n')
        const updated = original.slice(0, start) + 'export const articles: Article[] = [\n' + serialized + '\n]\n' + original.slice(end)
        writeFileSync(path, updated, 'utf8')
        reply(200, { article: savedArticle })
      } catch (error) {
        reply(400, { error: error instanceof Error ? error.message : '保存失败' })
      }
    })
  },
})

const staticSeoFiles = (siteOrigin: string) => ({
  name: 'static-seo-files',
  generateBundle(this: {
    emitFile: (asset: { type: 'asset'; fileName: string; source: string }) => void
  }) {
    const pageEntries = [
      { path: '/', lastmod: latestArticleDate },
      { path: '/bots/', lastmod: '2026-11-16' },
      { path: '/about/', lastmod: latestArticleDate },
      ...categories
        .filter(({ id }) => id !== 'all' && isCategoryIndexable(id))
        .map(({ id }) => ({
          path: `/category/${id}/`,
          lastmod:
            articles
              .filter((article) => article.categoryId === id)
              .reduce((latest, article) => (article.date > latest ? article.date : latest), '') ||
            latestArticleDate,
        })),
    ]
    const articleEntries = articles.map(({ slug, date, updatedDate }) => ({
      path: `/article/${slug}/`,
      lastmod: updatedDate ?? date,
    }))
    const createUrlSet = (entries: { path: string; lastmod: string }[]) =>
      [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        ...entries.map(
          ({ path, lastmod }) =>
            `  <url>\n    <loc>${escapeXml(`${siteOrigin}${path}`)}</loc>\n    <lastmod>${lastmod}T00:00:00+08:00</lastmod>\n  </url>`,
        ),
        '</urlset>',
        '',
      ].join('\n')
    const sitemapIndex = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...[
        { path: '/sitemaps/page-sitemap.xml', lastmod: latestArticleDate },
        { path: '/sitemaps/article-sitemap.xml', lastmod: latestArticleDate },
      ].map(
        ({ path, lastmod }) =>
          `  <sitemap>\n    <loc>${escapeXml(`${siteOrigin}${path}`)}</loc>\n    <lastmod>${lastmod}T00:00:00+08:00</lastmod>\n  </sitemap>`,
      ),
      '</sitemapindex>',
      '',
    ].join('\n')

    this.emitFile({
      type: 'asset',
      fileName: 'robots.txt',
      source: `User-agent: *\nAllow: /\n\nSitemap: ${siteOrigin}/sitemap.xml\n`,
    })
    this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemapIndex })
    this.emitFile({
      type: 'asset',
      fileName: 'sitemaps/page-sitemap.xml',
      source: createUrlSet(pageEntries),
    })
    this.emitFile({
      type: 'asset',
      fileName: 'sitemaps/article-sitemap.xml',
      source: createUrlSet(articleEntries),
    })
    const llms = [
      '# Grok Bot 实验室',
      '',
      '> Grok Bot 使用指南、场景实战、Bot 市场、问题排查与产品动态。',
      '',
      '## 核心页面',
      `- [文章首页](${siteOrigin}/): 浏览全部已发布的 Grok Bot 教程与产品记录`,
      `- [Bot 市场](${siteOrigin}/bots/): 浏览 Grok Bot 官方 Marketplace 的中文分类目录`,
      `- [关于本站](${siteOrigin}/about/): 了解本站内容范围、维护方式与项目联系入口`,
      '',
      '## 最新文章',
      ...articles.slice(0, 10).map((article) =>
        `- [${article.title}](${siteOrigin}/article/${article.slug}/): ${article.description}`,
      ),
      '',
    ].join('\n')
    this.emitFile({ type: 'asset', fileName: 'llms.txt', source: llms })
  },
})

// https://vite.dev/config/
export default defineConfig(() => {
  return {
    plugins: [
      localArticleSavePlugin(),
      localR2UploadPlugin(),
      previewStaticRoutesPlugin(),
      vue(),
      vueJsx(),
      vueDevTools(),
      staticSeoFiles(SITE_ORIGIN),
    ],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      port: PORT,
      // 监听所有网卡，便于局域网内其他设备访问
      host: true,
    },
    preview: {
      port: PORT,
      host: true,
    },
    ssgOptions: {
      dirStyle: 'nested',
      includedRoutes: () => includedRoutes,
    },
  } satisfies UserConfig & {
    ssgOptions: { dirStyle: 'nested'; includedRoutes: () => string[] }
  }
})
