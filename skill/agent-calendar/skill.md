---
name: agent-calendar
description: 通过 agent-cal 命令行工具操作飞书日历：查看日程、创建日程、删除日程、查询忙闲。当用户需要进行任何日历相关操作时使用此 skill。
---

# Agent Calendar Skill

通过 `agent-cal` CLI 工具操作飞书日历。所有命令输出 JSON 格式。

## 命令列表

### 查看用户信息
```bash
agent-cal +me
```

### 查看日程
```bash
# 查看今天的日程
agent-cal +list

# 查看指定日期的日程
agent-cal +list --date 2026-06-27
```

### 创建日程
```bash
agent-cal +create --summary "会议标题" --start "2026-06-27T15:00:00" --end "2026-06-27T16:00:00"
```

可选参数：
- `--description "描述"` — 日程描述

### 删除日程
```bash
agent-cal +delete --event-id <event_id>
```

### 查询忙闲状态
```bash
agent-cal +freebusy
agent-cal +freebusy --time-min "2026-06-27T09:00:00" --time-max "2026-06-27T18:00:00"
```

## 使用示例

当用户说：
- "我今天有什么安排" → 运行 `agent-cal +list`
- "明天下午3点帮我建个会议" → 运行 `agent-cal +create --summary "会议" --start "..." --end "..."`
- "帮我看看这周的日程" → 运行 `agent-cal +list --date 2026-06-27`（依次查每天）
- "删掉下午的那个会议" → 先查日程找到 event_id，再运行 `agent-cal +delete`
- "我什么时候有空" → 运行 `agent-cal +freebusy`

## 注意事项

- 所有时间使用 ISO 格式：`2026-06-27T15:00:00`
- 首次使用需要先运行 `agent-cal auth login` 完成授权
- 输出格式为 JSON，解析 `ok` 字段判断是否成功
