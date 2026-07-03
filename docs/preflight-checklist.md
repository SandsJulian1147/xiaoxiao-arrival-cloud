# 上线前检查清单

## 本地检查

- [ ] `npm install` 成功
- [ ] `.env.local` 已填写
- [ ] `npm run dev` 能启动
- [ ] 登录页能打开
- [ ] 邀请码能进入家庭空间
- [ ] 妈妈身份可登录
- [ ] 爸爸身份可登录
- [ ] 每日记录可保存
- [ ] 私密记录开关可保存
- [ ] 产检记录可保存
- [ ] 准备事项可保存和完成
- [ ] 家庭设置可保存
- [ ] 回忆册能自动生成
- [ ] 打印 / 保存 PDF 可用

## Supabase 检查

- [ ] 已执行 `supabase/simple_invite_schema.sql`
- [ ] `simple_families` 里有一条家庭空间
- [ ] `invite_code` 与 `APP_INVITE_CODE` 一致
- [ ] `simple_daily_entries` 写入正常
- [ ] `simple_checkups` 写入正常
- [ ] `simple_tasks` 写入正常

## Vercel 检查

- [ ] 已配置全部环境变量
- [ ] `SUPABASE_SERVICE_ROLE_KEY` 没有暴露在前端代码里
- [ ] 部署构建成功
- [ ] 生产域名可以打开
- [ ] 微信内置浏览器可以打开
- [ ] 关闭微信后再次打开仍保持登录

## 隐私检查

- [ ] 邀请码没有公开
- [ ] 不在 Cookie 里保存身体、心情、检查报告等隐私内容
- [ ] 仅自己可见记录不会被另一身份看到
- [ ] service role key 只存在服务端环境变量里
