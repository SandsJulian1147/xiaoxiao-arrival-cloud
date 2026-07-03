# 环境变量说明

## `NEXT_PUBLIC_SUPABASE_URL`

Supabase Project URL。

可以暴露给浏览器。

## `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Supabase anon public key。

可以暴露给浏览器。当前简化版本主要通过服务端读写数据库，但保留这个变量方便后续扩展。

## `SUPABASE_SERVICE_ROLE_KEY`

Supabase service role key。

只能放在服务端环境变量里，不能暴露到浏览器，也不要提交到 Git。

当前版本用它在服务端读写简化表。

## `NEXT_PUBLIC_APP_URL`

应用访问地址。

本地：

```bash
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

生产：

```bash
NEXT_PUBLIC_APP_URL=https://你的域名
```

## `APP_INVITE_CODE`

家庭邀请码。

需要和 Supabase `simple_families.invite_code` 一致。

## `APP_SESSION_SECRET`

用于签名登录 Cookie。

部署时必须换成一串足够长的随机字符。

可以用类似这样的方式生成：

```bash
openssl rand -base64 32
```
