const { request, getValidToken } = require('./auth');

const BASE = '/open-apis/calendar/v4';

async function apiCall(method, path, body) {
  const token = await getValidToken();
  const res = await request(method, BASE + path, body, {
    Authorization: `Bearer ${token}`,
  });
  if (res.code !== 0) {
    throw new Error(`API 错误: ${res.msg} (code: ${res.code})`);
  }
  return res.data;
}

async function listCalendars() {
  const data = await apiCall('GET', '/calendars');
  return data.calendar_list || [];
}

async function getDefaultCalendarId() {
  const config = require('./config');
  const appConfig = config.load();
  if (appConfig.primary_calendar_id) return appConfig.primary_calendar_id;

  const calendars = await listCalendars();
  const primary = calendars.find((c) => c.type === 'primary') || calendars[0];
  if (!primary) throw new Error('未找到可用日历');

  appConfig.primary_calendar_id = primary.calendar_id;
  config.save(appConfig);
  return primary.calendar_id;
}

async function listEvents(start, end) {
  const calId = await getDefaultCalendarId();
  const params = new URLSearchParams();
  if (start) params.set('start_time', start);
  if (end) params.set('end_time', end);
  params.set('page_size', '50');

  const qs = params.toString() ? `?${params.toString()}` : '';
  const data = await apiCall('GET', `/calendars/${calId}/events${qs}`);
  return data.items || [];
}

async function getEvent(eventId) {
  const calId = await getDefaultCalendarId();
  return apiCall('GET', `/calendars/${calId}/events/${eventId}`);
}

async function createEvent({ summary, description, start, end, attendees }) {
  const calId = await getDefaultCalendarId();

  const event = {
    summary,
    description: description || '',
    start_time: {
      timestamp: String(Math.floor(new Date(start).getTime() / 1000)),
    },
    end_time: {
      timestamp: String(Math.floor(new Date(end).getTime() / 1000)),
    },
  };

  if (attendees && attendees.length > 0) {
    event.attendees = attendees.map((email) => ({ type: 'user', user_id: email }));
  }

  return apiCall('POST', `/calendars/${calId}/events`, event);
}

async function deleteEvent(eventId) {
  const calId = await getDefaultCalendarId();
  return apiCall('DELETE', `/calendars/${calId}/events/${eventId}`);
}

async function updateEvent(eventId, updates) {
  const calId = await getDefaultCalendarId();
  return apiCall('PATCH', `/calendars/${calId}/events/${eventId}`, updates);
}

async function getFreeBusy(timeMin, timeMax) {
  const calId = await getDefaultCalendarId();
  const params = new URLSearchParams({
    time_min: timeMin,
    time_max: timeMax,
  });
  return apiCall('GET', `/calendars/${calId}/freebusy?${params.toString()}`);
}

module.exports = {
  listCalendars,
  getDefaultCalendarId,
  listEvents,
  getEvent,
  createEvent,
  deleteEvent,
  updateEvent,
  getFreeBusy,
};
