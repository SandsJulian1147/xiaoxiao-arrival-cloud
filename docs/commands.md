# 常用命令

## 安装依赖

```bash
cd outputs/xiaoxiao-arrival-cloud
npm install
```

## 本地启动

```bash
npm run dev
```

## 类型检查

```bash
npm run typecheck
```

## 构建

```bash
npm run build
```

## Supabase SQL

当前推荐先执行简化邀请码版：

```text
supabase/simple_invite_schema.sql
```

如果你已经执行过旧版简化表，再执行一次附件字段迁移：

```text
supabase/simple_invite_attachments_migration.sql
```

不要在当前简化版里执行完整账号版 SQL；`schema.sql` 和 `rls.sql` 只是未来升级正式账号系统时的参考。

## 部署

推荐部署到 Vercel：

1. 把项目推到 GitHub
2. Vercel 导入仓库
3. 配置环境变量
4. 部署

完整步骤见：

```text
docs/deploy.md
```
