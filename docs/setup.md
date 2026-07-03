# 环境和账号准备

## 必需环境

- Node.js 20 或更高版本
- npm / pnpm / yarn 任一包管理器
- Supabase 账号
- Vercel 账号，部署时使用

## 推荐安装

```bash
npm install
```

如果你习惯 pnpm：

```bash
pnpm install
```

## 需要从 Supabase 复制的值

写入 `.env.local`：

```bash
NEXT_PUBLIC_SUPABASE_URL=你的 Supabase Project URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=你的 Supabase anon public key
SUPABASE_SERVICE_ROLE_KEY=你的 service role key
NEXT_PUBLIC_APP_URL=http://localhost:3000
APP_INVITE_CODE=XIAO2026
APP_SESSION_SECRET=一串足够长的随机字符
```

注意：

- `NEXT_PUBLIC_SUPABASE_ANON_KEY` 可以给前端使用
- `SUPABASE_SERVICE_ROLE_KEY` 只能放服务端，不能暴露到浏览器
- `APP_INVITE_CODE` 是你们两个人进入家庭空间的邀请码
- `APP_SESSION_SECRET` 用来签名 Cookie，部署时必须换成随机长字符串
- 健康记录、检查报告、心情数据不要放 Cookie
- Cookie 只用于登录会话
