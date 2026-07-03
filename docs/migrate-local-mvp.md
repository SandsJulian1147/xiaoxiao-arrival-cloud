# 从本地 MVP 迁移数据

当前本地 MVP 的数据在浏览器里，可以通过「设置 -> 导出 JSON」拿到。

## 迁移思路

1. 在本地 MVP 导出 JSON
2. 云端版登录并创建家庭空间
3. 上传 JSON
4. 服务端读取 JSON
5. 写入：
   - `daily_entries`
   - `checkups`
   - `tasks`
   - `pregnancy_profiles`

## MVP JSON 字段映射

### profile

```text
profile.familyName -> families.name
profile.babyName -> pregnancy_profiles.baby_name
profile.dueDate -> pregnancy_profiles.due_date
profile.dailyReminderTime -> pregnancy_profiles.daily_reminder_time
profile.letter -> pregnancy_profiles.letter
```

### entries

```text
date -> daily_entries.entry_date
body -> daily_entries.body
mood -> daily_entries.mood
breakfast -> daily_entries.breakfast
lunch -> daily_entries.lunch
dinner -> daily_entries.dinner
cravings -> daily_entries.cravings
motherNote -> daily_entries.mother_note
fatherNote -> daily_entries.father_note
```

### checkups

```text
date -> checkups.checkup_date
hospital -> checkups.hospital
item -> checkups.item
nextDate -> checkups.next_date
note -> checkups.note
```

### tasks

```text
title -> tasks.title
due -> tasks.due_date
materials -> tasks.materials
done -> tasks.done
```

## 注意

当前本地 MVP 的照片是 base64 存在 JSON 里。云端版建议把照片单独上传到 Supabase Storage，再把文件路径写入 `attachments`。
