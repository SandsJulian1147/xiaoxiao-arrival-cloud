# 从零部署小小来临 Cloud MVP

这份文档按「简化邀请码 + 妈妈/爸爸身份」方案来部署。

## 1. 准备账号

需要：

- Supabase 账号
- Vercel 账号
- GitHub 账号，用来放代码仓库

## 2. 准备本地环境

需要 Node.js 20 或更高版本。

进入项目目录：

```bash
cd outputs/xiaoxiao-arrival-cloud
```

安装依赖：

```bash
npm install
```

复制环境变量文件：

```bash
cp .env.example .env.local
```

## 3. 创建 Supabase 项目

在 Supabase 控制台创建一个新项目。

创建后找到：

- Project URL
- anon public key
- service_role key

写入 `.env.local`：

```bash
NEXT_PUBLIC_SUPABASE_URL=你的 Project URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=你的 anon public key
SUPABASE_SERVICE_ROLE_KEY=你的 service_role key
NEXT_PUBLIC_APP_URL=http://localhost:3000
APP_INVITE_CODE=XIAO2026
APP_SESSION_SECRET=换成一串很长的随机字符
```

注意：`SUPABASE_SERVICE_ROLE_KEY` 只能放服务端环境变量，不要发给别人。

## 4. 创建数据库表

打开 Supabase SQL Editor，执行：

```text
supabase/setup_simple_invite_schema_safe.sql
```

它会创建：

- `simple_families`
- `simple_members`
- `simple_daily_entries`
- `simple_checkups`
- `simple_tasks`

并插入默认邀请码：

```text
XIAO2026
```

如果你想换邀请码，可以改 SQL 末尾的：

```sql
values ('我们的等待', 'XIAO2026')
```

也要同步修改 `.env.local` 里的：

```bash
APP_INVITE_CODE=你的新邀请码
```

## 5. 本地运行

```bash
npm run dev
```

打开：

```text
http://localhost:3000
```

测试流程：

1. 输入邀请码
2. 选择妈妈或爸爸
3. 进入家庭空间
4. 保存家庭设置
5. 写一条每日记录
6. 添加一个产检
7. 添加一个准备事项

## 6. 构建检查

```bash
npm run typecheck
npm run build
```

如果通过，就可以部署。

## 7. 推到 GitHub

在项目目录初始化仓库：

```bash
git init
git add .
git commit -m "Initial cloud MVP"
```

然后创建 GitHub 仓库并推送。

## 8. 部署到 Vercel

1. 打开 Vercel
2. Import Git Repository
3. 选择这个仓库
4. Framework 选择 Next.js
5. 添加环境变量

Vercel 环境变量：

```bash
NEXT_PUBLIC_SUPABASE_URL=你的 Project URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=你的 anon public key
SUPABASE_SERVICE_ROLE_KEY=你的 service_role key
NEXT_PUBLIC_APP_URL=https://你的域名
APP_INVITE_CODE=你的邀请码
APP_SESSION_SECRET=一串很长的随机字符
```

部署成功后，把 Vercel 网址发到微信里即可打开。

## 9. 微信内置浏览器测试

在微信里打开部署地址，测试：

- 是否能打开登录页
- 是否能输入邀请码
- 是否能选择妈妈/爸爸身份
- 是否能保存记录
- 关闭微信后重新打开是否仍保持登录

## 10. 重要提醒

- 这版是夫妻两个人使用的轻量版本
- 不要把邀请码发给无关的人
- 检查报告和身体心情数据属于隐私信息
- 后续如果要多人加入，再升级成正式账号系统
