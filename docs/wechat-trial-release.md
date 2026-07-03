# 微信试用发布清单

目标：把当前 MVP 发布成一个 HTTPS 网页，发到微信里可以直接打开、登录、记录和保存。

## 现在已经完成

- Supabase 数据库表已创建
- 本地 `.env.local` 已配置
- 本地网页可以运行
- 生产构建检查已通过
- `.env.local` 已被 `.gitignore` 忽略，不会提交真实密钥

## 1. 上传到 GitHub

在 GitHub 新建一个仓库，例如：

```text
xiaoxiao-arrival-cloud
```

然后在本机终端进入项目目录：

```bash
cd /Users/zengxin/Documents/Codex/2026-07-01/new-chat/outputs/xiaoxiao-arrival-cloud
```

初始化并提交：

```bash
git init
git add .
git commit -m "Initial cloud MVP"
```

按 GitHub 页面提示，把本地仓库推送上去。

## 2. 部署到 Vercel

打开 Vercel，选择：

```text
Add New Project -> Import Git Repository
```

选择刚才的 GitHub 仓库。

Framework 保持：

```text
Next.js
```

## 3. 填写 Vercel 环境变量

在 Vercel 项目的 Environment Variables 里添加：

```bash
NEXT_PUBLIC_SUPABASE_URL=https://xpahadvorznmexlkledo.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=你的 publishable / anon key
SUPABASE_SERVICE_ROLE_KEY=你的 secret / service role key
NEXT_PUBLIC_APP_URL=https://你的-vercel-域名
APP_INVITE_CODE=XIAO2026
APP_SESSION_SECRET=一串很长的随机字符
```

`NEXT_PUBLIC_APP_URL` 可以先等第一次部署成功后，再改成 Vercel 给你的域名。

## 4. 微信测试

部署成功后，把 Vercel 地址发到微信。

测试顺序：

1. 微信里打开链接
2. 输入邀请码 `XIAO2026`
3. 分别用妈妈、爸爸身份登录一次
4. 保存一条每日记录
5. 退出再打开，确认记录还在
6. 让另一部手机打开同一个链接，确认能看到共享记录

## 5. 暂时不做的事

这版先不接微信机器人、不做公众号菜单、不做图片上传存储。先确认夫妻两个人在微信浏览器里记录和查看是顺的。
