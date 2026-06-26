#!/usr/bin/env node

const { program } = require('commander');
const { login, getValidToken } = require('./auth');
const config = require('./config');
const api = require('./api');

program
  .name('agent-cal')
  .description('Agent Calendar CLI - 飞书日历 Agent 工具')
  .version('1.0.0');

program
  .command('auth')
  .description('认证管理')
  .command('login')
  .description('登录飞书并授权日历访问')
  .action(async () => {
    try {
      await login();
    } catch (err) {
      console.error(`错误: ${err.message}`);
      process.exit(1);
    }
  });

program
  .command('+me')
  .description('查看当前用户和日历信息')
  .action(async () => {
    try {
      const appConfig = config.load();
      const calendars = await api.listCalendars();
      const primary = calendars.find((c) => c.type === 'primary');

      console.log(JSON.stringify({
        ok: true,
        data: {
          user_name: appConfig.user_name || '未知',
          calendars: calendars.map((c) => ({
            calendar_id: c.calendar_id,
            summary: c.summary,
            type: c.type,
            role: c.role,
          })),
          primary_calendar_id: primary ? primary.calendar_id : null,
        },
      }, null, 2));
    } catch (err) {
      console.error(JSON.stringify({ ok: false, error: err.message }));
      process.exit(1);
    }
  });

program
  .command('+list')
  .description('查看日程列表')
  .option('--date <date>', '指定日期 (YYYY-MM-DD)，默认今天')
  .option('--start <timestamp>', '开始时间戳')
  .option('--end <timestamp>', '结束时间戳')
  .action(async (opts) => {
    try {
      let startTime, endTime;

      if (opts.start && opts.end) {
        startTime = opts.start;
        endTime = opts.end;
      } else {
        const now = new Date();
        const targetDate = opts.date ? new Date(opts.date) : now;
        const dayStart = new Date(targetDate);
        dayStart.setHours(0, 0, 0, 0);
        const dayEnd = new Date(targetDate);
        dayEnd.setHours(23, 59, 59, 999);

        if (opts.date) {
          startTime = String(Math.floor(dayStart.getTime() / 1000));
          endTime = String(Math.floor(dayEnd.getTime() / 1000));
        } else {
          startTime = String(Math.floor(now.getTime() / 1000));
          endTime = String(Math.floor(dayEnd.getTime() / 1000));
        }
      }

      const events = await api.listEvents(startTime, endTime);
      console.log(JSON.stringify({
        ok: true,
        data: events.map((e) => ({
          event_id: e.event_id,
          summary: e.summary || '(无标题)',
          start: e.start_time ? new Date(Number(e.start_time.timestamp) * 1000).toISOString() : null,
          end: e.end_time ? new Date(Number(e.end_time.timestamp) * 1000).toISOString() : null,
          status: e.status,
          description: e.description || '',
        })),
        count: events.length,
      }, null, 2));
    } catch (err) {
      console.error(JSON.stringify({ ok: false, error: err.message }));
      process.exit(1);
    }
  });

program
  .command('+create')
  .description('创建日程')
  .requiredOption('--summary <summary>', '日程标题')
  .option('--description <description>', '日程描述')
  .requiredOption('--start <start>', '开始时间 (ISO 格式，如 2026-06-27T15:00:00)')
  .requiredOption('--end <end>', '结束时间 (ISO 格式)')
  .action(async (opts) => {
    try {
      const event = await api.createEvent({
        summary: opts.summary,
        description: opts.description,
        start: opts.start,
        end: opts.end,
      });

      console.log(JSON.stringify({
        ok: true,
        data: {
          event_id: event.event_id,
          summary: event.summary,
          start: event.start_time ? new Date(Number(event.start_time.timestamp) * 1000).toISOString() : null,
          end: event.end_time ? new Date(Number(event.end_time.timestamp) * 1000).toISOString() : null,
        },
        message: '日程创建成功',
      }, null, 2));
    } catch (err) {
      console.error(JSON.stringify({ ok: false, error: err.message }));
      process.exit(1);
    }
  });

program
  .command('+delete')
  .description('删除日程')
  .requiredOption('--event-id <eventId>', '日程 ID')
  .action(async (opts) => {
    try {
      await api.deleteEvent(opts.eventId);
      console.log(JSON.stringify({
        ok: true,
        message: '日程删除成功',
      }));
    } catch (err) {
      console.error(JSON.stringify({ ok: false, error: err.message }));
      process.exit(1);
    }
  });

program
  .command('+freebusy')
  .description('查询忙闲状态')
  .option('--time-min <time>', '开始时间 (ISO 格式)')
  .option('--time-max <time>', '结束时间 (ISO 格式)')
  .action(async (opts) => {
    try {
      const now = new Date();
      const timeMin = opts.timeMin || new Date(now.setHours(9, 0, 0, 0)).toISOString();
      const timeMax = opts.timeMax || new Date(now.setHours(18, 0, 0, 0)).toISOString();

      const result = await api.getFreeBusy(
        String(Math.floor(new Date(timeMin).getTime() / 1000)),
        String(Math.floor(new Date(timeMax).getTime() / 1000))
      );

      console.log(JSON.stringify({
        ok: true,
        data: result,
      }, null, 2));
    } catch (err) {
      console.error(JSON.stringify({ ok: false, error: err.message }));
      process.exit(1);
    }
  });

program.parse();
