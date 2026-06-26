const fs = require('fs');
const path = require('path');
const os = require('os');

const CONFIG_DIR = path.join(os.homedir(), '.agent-calendar');
const CONFIG_FILE = path.join(CONFIG_DIR, 'config.json');

const DEFAULT_CONFIG = {
  app_id: '',
  app_secret: '',
  access_token: '',
  refresh_token: '',
  token_expires_at: 0,
  user_name: '',
  primary_calendar_id: '',
};

function ensureConfigDir() {
  if (!fs.existsSync(CONFIG_DIR)) {
    fs.mkdirSync(CONFIG_DIR, { recursive: true });
  }
}

function load() {
  ensureConfigDir();
  if (!fs.existsSync(CONFIG_FILE)) {
    return { ...DEFAULT_CONFIG };
  }
  try {
    const data = fs.readFileSync(CONFIG_FILE, 'utf-8');
    return { ...DEFAULT_CONFIG, ...JSON.parse(data) };
  } catch {
    return { ...DEFAULT_CONFIG };
  }
}

function save(config) {
  ensureConfigDir();
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2), 'utf-8');
}

function getAppId() {
  return process.env.FEISHU_APP_ID || load().app_id;
}

function getAppSecret() {
  return process.env.FEISHU_APP_SECRET || load().app_secret;
}

module.exports = { load, save, getAppId, getAppSecret, CONFIG_FILE };
