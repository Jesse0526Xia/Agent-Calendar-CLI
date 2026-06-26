const http = require('http');
const https = require('https');
const url = require('url');
const config = require('./config');

const FEISHU_BASE = 'https://open.feishu.cn';

async function request(method, path, body, headers = {}) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(path, FEISHU_BASE);
    const options = {
      hostname: parsed.hostname,
      port: 443,
      path: parsed.pathname + parsed.search,
      method,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        ...headers,
      },
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch {
          reject(new Error(`Invalid response: ${data}`));
        }
      });
    });

    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function getTenantAccessToken(appId, appSecret) {
  const res = await request('POST', '/open-apis/auth/v3/tenant_access_token/internal', {
    app_id: appId,
    app_secret: appSecret,
  });
  if (res.code !== 0) {
    throw new Error(`获取 tenant_access_token 失败: ${res.msg}`);
  }
  return res.tenant_access_token;
}

async function getUserAccessToken(tenantToken, code) {
  const res = await request('POST', '/open-apis/authen/v1/oidc/access_token', {
    grant_type: 'authorization_code',
    code,
  }, {
    Authorization: `Bearer ${tenantToken}`,
  });
  if (res.code !== 0) {
    throw new Error(`获取 user_access_token 失败: ${res.msg}`);
  }
  return res.data;
}

async function refreshUserAccessToken(tenantToken, refreshToken) {
  const res = await request('POST', '/open-apis/authen/v1/oidc/refresh_access_token', {
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
  }, {
    Authorization: `Bearer ${tenantToken}`,
  });
  if (res.code !== 0) {
    throw new Error(`刷新 token 失败: ${res.msg}`);
  }
  return res.data;
}

async function getUserInfo(userToken) {
  const res = await request('GET', '/open-apis/authen/v1/user_info', null, {
    Authorization: `Bearer ${userToken}`,
  });
  if (res.code !== 0) {
    throw new Error(`获取用户信息失败: ${res.msg}`);
  }
  return res.data;
}

function login() {
  const appConfig = config.load();
  const appId = config.getAppId();
  const appSecret = config.getAppSecret();

  if (!appId || !appSecret) {
    console.error('错误: 请先设置 FEISHU_APP_ID 和 FEISHU_APP_SECRET 环境变量，');
    console.error('或者在配置文件中设置 app_id 和 app_secret。');
    console.error(`配置文件路径: ${config.CONFIG_FILE}`);
    process.exit(1);
  }

  return new Promise((resolve, reject) => {
    const server = http.createServer(async (req, res) => {
      const parsed = url.parse(req.url, true);

      if (parsed.pathname === '/callback') {
        const code = parsed.query.code;
        if (!code) {
          res.writeHead(400, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end('<h1>授权失败：未收到授权码</h1>');
          server.close();
          reject(new Error('未收到授权码'));
          return;
        }

        try {
          const tenantToken = await getTenantAccessToken(appId, appSecret);
          const tokenData = await getUserAccessToken(tenantToken, code);
          const userInfo = await getUserInfo(tokenData.access_token);

          appConfig.app_id = appId;
          appConfig.app_secret = appSecret;
          appConfig.access_token = tokenData.access_token;
          appConfig.refresh_token = tokenData.refresh_token;
          appConfig.token_expires_at = Date.now() + tokenData.expires_in * 1000;
          appConfig.user_name = userInfo.name || '';
          config.save(appConfig);

          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end('<h1>授权成功！</h1><p>你可以关闭此页面。</p>');

          console.log('OK: 认证成功');
          server.close();
          resolve();
        } catch (err) {
          res.writeHead(500, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(`<h1>授权失败: ${err.message}</h1>`);
          server.close();
          reject(err);
        }
      }
    });

    const PORT = 3456;
    server.listen(PORT, '127.0.0.1', () => {
      const redirectUri = `http://127.0.0.1:${PORT}/callback`;
      const scope = encodeURIComponent('calendar:calendar calendar:calendar:readonly contact:user.base:readonly');
      const authUrl = `https://open.feishu.cn/open-apis/authen/v1/authorize?app_id=${appId}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=${scope}`;

      console.log('请点击以下链接登录并授权日历：');
      console.log('');
      console.log(authUrl);
      console.log('');
    });
  });
}

async function getValidToken() {
  const appConfig = config.load();
  const appId = config.getAppId();
  const appSecret = config.getAppSecret();

  if (!appConfig.access_token) {
    throw new Error('未授权，请先运行 agent-cal auth login');
  }

  if (Date.now() < appConfig.token_expires_at - 60000) {
    return appConfig.access_token;
  }

  if (!appConfig.refresh_token) {
    throw new Error('token 已过期且无 refresh_token，请重新运行 agent-cal auth login');
  }

  const tenantToken = await getTenantAccessToken(appId, appSecret);
  const tokenData = await refreshUserAccessToken(tenantToken, appConfig.refresh_token);

  appConfig.access_token = tokenData.access_token;
  appConfig.refresh_token = tokenData.refresh_token;
  appConfig.token_expires_at = Date.now() + tokenData.expires_in * 1000;
  config.save(appConfig);

  return appConfig.access_token;
}

module.exports = { login, getValidToken, request, getUserInfo };
