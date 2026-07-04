# 国内网络可访问部署方案

当前 Vercel 部署已经成功，但 `vercel.app` 在部分网络里会出现 `ERR_CONNECTION_CLOSED`。这不是应用代码问题，而是访问链路不稳定。

更适合微信试用的方案：

## 方案 A：先绑定自己的域名到 Vercel

优点：最快。

缺点：如果底层到 Vercel 的连接仍被关闭，自定义域名也可能不稳定。

操作：

1. Vercel 左侧点 `Domains`
2. 添加自己的域名，例如 `baby.example.com`
3. 按 Vercel 提示配置 DNS
4. 环境变量 `NEXT_PUBLIC_APP_URL` 改成新域名
5. Redeploy

## 方案 B：部署到国内云服务器

优点：微信和国内网络访问更稳。

缺点：需要一台云服务器。如果绑定正式域名，通常需要备案。

推荐形态：

- 腾讯云轻量应用服务器 / 阿里云 ECS
- Docker 部署本项目
- Supabase 继续作为数据库

本项目已经准备了：

- `Dockerfile`
- `.dockerignore`
- Next.js standalone 输出

服务器上需要配置这些环境变量：

```bash
NEXT_PUBLIC_SUPABASE_URL=https://xpahadvorznmexlkledo.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=你的 publishable key
SUPABASE_SERVICE_ROLE_KEY=你的 secret key
NEXT_PUBLIC_APP_URL=https://你的访问地址
APP_INVITE_CODE=XIAO2026
APP_SESSION_SECRET=一串很长的随机字符
```

## 方案 C：继续本地试用

如果只是你自己继续迭代，可以继续用：

```bash
/Users/zengxin/Documents/Codex/2026-07-01/new-chat/outputs/xiaoxiao-arrival-cloud/run-local.sh
```

但本地地址不能直接发给微信里的另一台手机长期使用。
