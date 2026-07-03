# 夫妻协作流程

## 首次使用

1. 爸爸或妈妈注册账号
2. 创建家庭空间
3. 填写宝宝昵称、预产期、每日提醒时间
4. 生成邀请链接
5. 另一方打开邀请链接并登录
6. 系统写入 `family_members`

## 记录权限

推荐权限：

- `shared`：夫妻双方可见
- `private`：仅作者可见
- `mother_private`：仅妈妈可见

默认：

- 每日身体和心情：默认 shared，但可切 private
- 产检：默认 shared
- 手续清单：默认 shared
- 爸爸记录：默认 shared
- 妈妈私密记录：private

## 数据归属

每条记录都保存：

- `family_id`
- `created_by`
- `visibility`
- `created_at`
- `updated_at`

这样以后可以做：

- 谁写的
- 谁修改的
- 哪些内容进入回忆册
- 哪些内容仅自己可见
