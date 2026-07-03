# 云端同步进度

## 已接入服务端同步

当前简化协作版已通过 server actions 接入 Supabase service role：

- 邀请码登录
- 妈妈 / 爸爸身份 Cookie
- 家庭空间读取
- 每日记录读取 / 新增 / 修改
- 产检记录读取 / 新增 / 删除
- 准备事项读取 / 新增 / 完成切换 / 删除
- 家庭设置读取 / 保存
- 每日记录共享 / 仅自己可见
- 最近七天回忆册自动生成
- 回忆册打印 / 保存 PDF
- 每日记录轻量附件链接
- 产检报告轻量链接
- 最近提醒列表
- 每日记录 / 产检 / 准备事项提醒派生

## 需要先执行的 SQL

在 Supabase SQL Editor 执行：

```text
supabase/simple_invite_schema.sql
```

这会创建：

- `simple_families`
- `simple_members`
- `simple_daily_entries`
- `simple_checkups`
- `simple_tasks`

并插入默认邀请码：

```text
XIAO2026
```

## 需要配置的环境变量

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
NEXT_PUBLIC_APP_URL=http://localhost:3000
APP_INVITE_CODE=XIAO2026
APP_SESSION_SECRET=replace-with-a-long-random-string
```

## 仍未完成

- Supabase Storage 文件上传
- 微信提醒或公众号提醒
- 部署到 Vercel
