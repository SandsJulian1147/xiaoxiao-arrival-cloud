# 小小来临 Cloud MVP

这是「小小来临」从本地 MVP 进入云端协作版本的项目骨架。

目标：

- 爸爸妈妈用家庭邀请码登录
- 加入同一个家庭空间
- 共同填写每日记录、产检、准备事项
- 支持妈妈私密记录
- 支持照片和检查报告后续上传到 Supabase Storage
- 适配微信内置浏览器打开和填写
- 为微信提醒和群消息记录预留服务端入口

## 当前推荐登录方式

先采用轻量方案：

```text
家庭邀请码 + 身份选择（妈妈 / 爸爸）
```

详细方案见：

```text
docs/simple-invite-login.md
```

## 本地运行

需要 Node.js 20+。

```bash
npm install
cp .env.example .env.local
npm run dev
```

打开：

```text
http://localhost:3000
```

## Supabase 设置

1. 创建 Supabase 项目
2. 在 SQL Editor 里依次执行：
   - `supabase/simple_invite_schema.sql`
3. 复制 Project URL、anon key、service role key 到 `.env.local`
4. 设置 `APP_INVITE_CODE` 和 `APP_SESSION_SECRET`

完整部署步骤见：

```text
docs/deploy.md
```

上线前建议先看：

```text
docs/what-you-need.md
docs/preflight-checklist.md
docs/env-vars.md
```

## 当前状态

这个目录目前是云端版项目骨架，还没有安装依赖，也还没有连接真实 Supabase 项目。
当前可立即试用的本地 MVP 仍在：

```text
../pregnancy-mvp/index.html
```

云端同步进度见：

```text
docs/cloud-sync-status.md
```
