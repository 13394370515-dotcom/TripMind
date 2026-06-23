import 'dotenv/config'
import express from 'express'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { searchTravelInfo } from './services/searchProvider.js'

const app = express()
const port = process.env.PORT || 3001
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const distPath = path.resolve(__dirname, '../dist')
const apiHits = new Map()
const DEEPSEEK_TIMEOUT_MS = Number(process.env.DEEPSEEK_TIMEOUT_MS || 80000)

app.use(express.json({ limit: '1mb' }))

function apiRateLimit(request, response, next) {
  const windowMs = 60 * 1000
  const maxRequests = Number(process.env.API_RATE_LIMIT_PER_MINUTE || 12)
  const key = request.ip || request.headers['x-forwarded-for'] || 'unknown'
  const now = Date.now()
  const current = apiHits.get(key) || { count: 0, resetAt: now + windowMs }

  if (now > current.resetAt) {
    current.count = 0
    current.resetAt = now + windowMs
  }

  current.count += 1
  apiHits.set(key, current)

  if (current.count > maxRequests) {
    return response.status(429).json({
      message: '请求太频繁了，请稍后再试。',
    })
  }

  return next()
}

app.get('/api/health', (_request, response) => {
  response.json({
    ok: true,
    service: 'tripmind',
  })
})

app.use('/api', apiRateLimit)

function cleanJsonContent(content) {
  const cleaned = content
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim()

  const firstBrace = cleaned.indexOf('{')
  const lastBrace = cleaned.lastIndexOf('}')

  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return cleaned.slice(firstBrace, lastBrace + 1)
  }

  return cleaned
}

function parsePlan(content) {
  const cleanedContent = cleanJsonContent(content)
  return JSON.parse(cleanedContent)
}

async function fetchDeepSeek(payload) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), DEEPSEEK_TIMEOUT_MS)

  try {
    return await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    })
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error(`DeepSeek request timed out after ${DEEPSEEK_TIMEOUT_MS}ms`, {
        cause: error,
      })
    }

    throw error
  } finally {
    clearTimeout(timeout)
  }
}

function buildDeepSeekPrompt(userInput, searchResult) {
  return `
你是专业旅行规划师，不是普通聊天助手。你会收到用户偏好和联网搜索参考资料。

关键规则：
1. 必须尽量基于搜索参考资料生成行程。
2. 搜索资料没有覆盖的信息，不要编造精确事实。
3. 景点开放时间、票价、预约规则、酒店价格、餐厅营业时间、交通时刻表必须标注“建议出发前核实”。
4. 每天行程必须包含游玩时长、交通方式、交通耗时、餐饮候选、住宿建议、预算粗估和注意事项。
5. 餐厅不要只推荐一家；如推荐具体餐厅，至少给 3 个候选，或推荐餐饮区域/类型。
6. 路线要考虑地理顺路，避免无意义折返。
7. 根据老人、小孩、情侣、朋友、团建等不同人群调整节奏和内容。
8. 根据旅行强度控制每天景点数量和步行量。
9. 根据交通偏好安排公共交通、打车、自驾或混合方式。
10. 必须输出合法 JSON，方便前端结构化展示；不要输出 Markdown，不要添加 JSON 之外的解释。
11. 控制篇幅：每天安排 2-3 个核心点位即可，每个字段用简洁中文，避免长段落。
12. 不要复制搜索资料原文，不要输出大段参考来源。sources 字段返回空数组 [] 即可，后端会补充来源。
13. 必须保证 JSON 完整闭合，不能截断。

用户输入：
${JSON.stringify(userInput, null, 2)}

联网搜索状态：
${searchResult.statusText}

搜索参考资料 compactSearchContext：
${JSON.stringify(searchResult.compactSearchContext, null, 2)}

请严格返回以下 JSON 结构：
{
  "summary": {
    "destination": "",
    "days": 0,
    "suitableFor": "",
    "pace": "",
    "budgetOverview": "",
    "recommendedStayAreas": [],
    "routeLogic": "",
    "searchStatus": "",
    "reliabilityNote": ""
  },
  "dailyPlans": [
    {
      "day": 1,
      "theme": "",
      "walkingIntensity": "",
      "estimatedTotalWalkingTime": "",
      "schedule": {
        "morning": { "duration": "", "items": [] },
        "afternoon": { "duration": "", "items": [] },
        "evening": { "duration": "", "items": [] }
      },
      "transport": [],
      "food": {
        "lunch": { "area": "", "tasteNotes": "", "options": [] },
        "dinner": { "area": "", "tasteNotes": "", "options": [] }
      },
      "tips": [],
      "needToVerify": []
    }
  ],
  "hotelAdvice": {
    "recommendedAreas": [],
    "budgetLevels": [],
    "notes": []
  },
  "budgetEstimate": {
    "transport": "",
    "food": "",
    "tickets": "",
    "hotel": "",
    "total": "",
    "notes": []
  },
  "sources": [],
  "verificationChecklist": []
}

schedule.items 中每个项目尽量包含：
{
  "name": "",
  "type": "",
  "reason": "",
  "estimatedVisitDuration": "",
  "ticketOrReservationNote": "",
  "openingHoursNote": "",
  "crowdNote": "",
  "suitableFor": "",
  "photoFriendly": "",
  "rainFriendly": "",
  "verifyNote": ""
}

transport 中每项尽量包含：
{
  "from": "",
  "to": "",
  "method": "",
  "estimatedTime": "",
  "transferComplexity": "",
  "parkingNote": "",
  "notes": ""
}

food.options 中每项尽量包含：
{
  "nameOrType": "",
  "reason": "",
  "priceLevel": "",
  "verifyNote": ""
}

sources 字段请返回 []。如果搜索未启用或资料不足，也要在 reliabilityNote 和 verificationChecklist 中说明。
`.trim()
}

function buildChatPrompt({ message, userInput, currentPlan, searchResult }) {
  return `
你是 TripMind 的旅行规划助手。用户已经有一份旅行方案，现在提出了追问或修改意见。

请根据用户问题、原始需求、当前方案和联网搜索资料回答。
如果用户要求重做或调整行程，请给出清晰的调整建议；如果需要实时信息，必须提醒“建议出发前核实”。
不要编造精确开放时间、票价、酒店价格、餐厅营业状态、交通班次。

用户问题：
${message}

原始需求：
${JSON.stringify(userInput, null, 2)}

当前方案：
${JSON.stringify(currentPlan, null, 2)}

联网搜索状态：
${searchResult.statusText}

搜索参考资料：
${JSON.stringify(searchResult.compactSearchContext, null, 2)}

请返回 JSON：
{
  "answer": "面向用户的中文回答",
  "suggestedChanges": [],
  "sources": [],
  "verificationChecklist": []
}
`.trim()
}

app.post('/api/trips', async (request, response) => {
  if (!process.env.DEEPSEEK_API_KEY) {
    return response.status(500).json({
      message: '后端还没有配置 DEEPSEEK_API_KEY，请先在 .env 文件中填写你的 DeepSeek Key。',
    })
  }

  const userInput = request.body
  const { destination, days, budgetLevel } = userInput

  if (!destination || !days || !budgetLevel) {
    return response.status(400).json({
      message: '请填写目的地、出行天数和预算档位。',
    })
  }

  const searchResult = await searchTravelInfo(userInput)

  try {
    const deepseekResponse = await fetchDeepSeek({
      model: 'deepseek-chat',
      messages: [
        {
          role: 'system',
          content:
            '你是专业的中文自由行规划师，擅长基于搜索资料生成结构化、可执行、谨慎标注需核实信息的旅行方案。',
        },
        {
          role: 'user',
          content: buildDeepSeekPrompt(userInput, searchResult),
        },
      ],
      temperature: 0.5,
      max_tokens: 8000,
      response_format: { type: 'json_object' },
    })

    if (!deepseekResponse.ok) {
      const errorText = await deepseekResponse.text()
      console.error('DeepSeek API error:', errorText.slice(0, 500))

      return response.status(502).json({
        message: 'DeepSeek API 请求失败，请检查 API Key 或稍后重试。',
        searchStatus: searchResult.status,
      })
    }

    const data = await deepseekResponse.json()
    const content = data.choices?.[0]?.message?.content

    if (!content) {
      return response.status(502).json({
        message: 'DeepSeek 没有返回可用的行程内容。',
        searchStatus: searchResult.status,
      })
    }

    try {
      const plan = parsePlan(content)

      return response.json({
        ...plan,
        searchStatus: searchResult.status,
        searchStatusText: searchResult.statusText,
        searchError: searchResult.error,
        searchDiagnostics: searchResult.diagnostics,
        sources: plan.sources?.length ? plan.sources : searchResult.sources,
      })
    } catch (parseError) {
      console.error('Plan JSON parse error:', parseError.message)

      return response.status(502).json({
        message: '这次行程内容没有整理完整，请重新生成一次。',
        searchStatus: searchResult.status,
      })
    }
  } catch (error) {
    console.error('Trip generation error:', error.message)

    return response.status(500).json({
      message: error.message.includes('timed out')
        ? '这次规划花的时间太久了。请稍后重试，或先减少旅行天数/偏好数量再生成。'
        : '生成行程时出现问题，请稍后重试。',
      searchStatus: searchResult.status,
    })
  }
})

app.post('/api/trips/chat', async (request, response) => {
  if (!process.env.DEEPSEEK_API_KEY) {
    return response.status(500).json({
      message: '后端还没有配置 DEEPSEEK_API_KEY，请先在 .env 文件中填写你的 DeepSeek Key。',
    })
  }

  const { message, userInput, currentPlan } = request.body

  if (!message?.trim()) {
    return response.status(400).json({
      message: '请输入你想追问或调整的内容。',
    })
  }

  const searchResult = await searchTravelInfo({
    ...(userInput || {}),
    followUpMessage: message.trim(),
  })

  try {
    const deepseekResponse = await fetchDeepSeek({
      model: 'deepseek-chat',
      messages: [
        {
          role: 'system',
          content:
            '你是专业中文旅行规划助手。你会基于当前行程、用户追问和联网搜索资料，给出清楚、可执行、谨慎标注需核实信息的回答。',
        },
        {
          role: 'user',
          content: buildChatPrompt({
            message: message.trim(),
            userInput,
            currentPlan,
            searchResult,
          }),
        },
      ],
      temperature: 0.5,
      max_tokens: 1800,
      response_format: { type: 'json_object' },
    })

    if (!deepseekResponse.ok) {
      const errorText = await deepseekResponse.text()
      console.error('DeepSeek chat error:', errorText.slice(0, 500))

      return response.status(502).json({
        message: 'DeepSeek 追问请求失败，请稍后重试。',
        searchStatus: searchResult.status,
        searchDiagnostics: searchResult.diagnostics,
      })
    }

    const data = await deepseekResponse.json()
    const content = data.choices?.[0]?.message?.content

    if (!content) {
      return response.status(502).json({
        message: 'DeepSeek 没有返回可用回答。',
        searchStatus: searchResult.status,
        searchDiagnostics: searchResult.diagnostics,
      })
    }

    try {
      const chatResult = parsePlan(content)

      return response.json({
        ...chatResult,
        searchStatus: searchResult.status,
        searchStatusText: searchResult.statusText,
        searchDiagnostics: searchResult.diagnostics,
        sources: chatResult.sources?.length ? chatResult.sources : searchResult.sources,
      })
    } catch {
      return response.json({
        answer: cleanJsonContent(content),
        suggestedChanges: [],
        sources: searchResult.sources,
        verificationChecklist: [
          '追问回答未能解析为结构化 JSON，已展示原始回答。',
          '实时变化信息建议出发前核实。',
        ],
        searchStatus: searchResult.status,
        searchStatusText: searchResult.statusText,
        searchDiagnostics: searchResult.diagnostics,
      })
    }
  } catch (error) {
    console.error('Trip chat error:', error.message)

    return response.status(500).json({
      message: error.message.includes('timed out')
        ? '这次调整花的时间太久了。请稍后重试，或把追问内容写得更具体一点。'
        : '处理追问时出现问题，请稍后重试。',
      searchStatus: searchResult.status,
      searchDiagnostics: searchResult.diagnostics,
    })
  }
})

app.use(express.static(distPath))

app.get(/^(?!\/api).*/, (_request, response) => {
  response.sendFile(path.join(distPath, 'index.html'))
})

app.listen(port, () => {
  console.log(`TripMind server is running on port ${port}`)
})
