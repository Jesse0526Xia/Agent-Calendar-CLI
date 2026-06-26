# Agent Calendar CLI

AI Agent 飞书日历工具，通过自然语言操控飞书日历。

## 安装

```bash
npm install -g agent-calendar
```

## 前置条件

1. 注册飞书个人账号
2. 在 [飞书开放平台](https://open.feishu.cn) 创建自建应用
3. 添加权限：`calendar:calendar`、`calendar:calendar:readonly`（用户身份）
4. 在安全设置中添加重定向 URL：`http://127.0.0.1:3456/callback`

## 配置

设置环境变量：

```bash
export FEISHU_APP_ID="你的AppID"
export FEISHU_APP_SECRET="你的AppSecret"
```

## 使用

```bash
# 登录授权
agent-cal auth login

# 查看用户信息
agent-cal +me

# 查看今日日程
agent-cal +list

# 查看指定日期日程
agent-cal +list --date 2026-06-27

# 创建日程
agent-cal +create --summary "会议标题" --start "2026-06-27T15:00:00" --end "2026-06-27T16:00:00"

# 删除日程
agent-cal +delete --event-id <event_id>

# 查询忙闲状态
agent-cal +freebusy
```

## Claude Code Skill

安装 skill 后可通过自然语言操作日历：

```bash
npx skills add https://github.com/你的用户名/agent-calendar --skill -g -y
```

然后直接说：
- "我今天有什么安排"
- "明天下午3点帮我建个会议"
- "帮我看看这周的日程"

## License

MIT
