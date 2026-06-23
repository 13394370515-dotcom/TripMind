# TripMind 部署说明

## 推荐方案：Render 单服务部署

这个项目现在可以用一个 Node 服务同时提供：

- 前端页面：`dist`
- 后端 API：`/api/trips`

这样部署后，用户访问同一个公网网址即可使用 TripMind。

## 1. 部署前检查

本地执行：

```bash
npm install
npm run build
npm run start
```

然后打开：

```text
http://localhost:3001/
```

如果能看到 TripMind 页面，说明生产形态可用。

## 2. 上传代码

建议先把项目上传到 GitHub。

注意：

- 不要上传 `.env`
- `.env.example` 可以上传
- API Key 只在部署平台的 Environment Variables 中配置

## 3. Render 配置

在 Render 新建 Web Service：

- Runtime: Node
- Build Command:

```bash
npm install && npm run build
```

- Start Command:

```bash
npm run start
```

## 4. 环境变量

在 Render 的 Environment Variables 中添加：

```bash
DEEPSEEK_API_KEY=你的 DeepSeek Key
BOCHA_API_KEY=你的 Bocha Key
BOCHA_SEARCH_ENDPOINT=https://api.bochaai.com/v1/web-search
API_RATE_LIMIT_PER_MINUTE=12
```

Render 会自动提供 `PORT`，不用手动设置。

## 5. 上线后检查

打开 Render 提供的网址，检查：

- 首页能打开
- 等待页动画能显示
- 点击生成后能返回行程
- 参考来源能展示
- 浏览器控制台没有明显错误

## 6. 成本和安全

公网开放后，任何人都可能触发 DeepSeek 和 Bocha 调用。当前项目已加入基础限流：

```bash
API_RATE_LIMIT_PER_MINUTE=12
```

如果访问量变大，建议后续增加：

- 用户登录
- 每日额度
- 验证码
- 更严格的服务端限流
- 调用日志与成本监控
