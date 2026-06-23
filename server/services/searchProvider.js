const DEFAULT_BOCHA_ENDPOINT = 'https://api.bochaai.com/v1/web-search'
const MAX_QUERIES = Number(process.env.MAX_TRAVEL_SEARCH_QUERIES || 5)
const MAX_RESULTS_PER_QUERY = 2
const SEARCH_TIMEOUT_MS = Number(process.env.BOCHA_SEARCH_TIMEOUT_MS || 7000)

const OFFICIAL_SOURCE_KEYWORDS = [
  '官网',
  '官方',
  '文旅',
  '文化和旅游',
  '交通',
  '地铁',
  '机场',
  '铁路',
  '百科',
  '地图',
  '攻略',
]

const LOW_QUALITY_KEYWORDS = ['广告', '推广', '招商', '加盟', '下载', '代购']

function uniqueItems(items) {
  return [...new Set(items.filter(Boolean).map((item) => item.trim()))]
}

function hasAnyKeyword(text, keywords) {
  return keywords.some((keyword) => text.includes(keyword))
}

function buildTravelQueries(userInput) {
  const {
    destination,
    days,
    date,
    relation,
    ageGroup,
    preferences = [],
    transportPreference,
    isSelfDriving,
    followUpMessage,
  } = userInput

  const baseQueries = [
    `${destination} 核心景点 开放时间 门票 预约`,
    `${destination} ${days}天 经典路线 自由行`,
    `${destination} 市内交通 地铁 公交 打车`,
    `${destination} 酒店 住宿区域 预算`,
    `${destination} 美食 当地口味 餐饮区域`,
    `${destination} 近期旅游 注意事项`,
  ]

  const peopleKeywords = [relation, ageGroup].filter(Boolean).join(' ')
  const preferenceKeywords = preferences.slice(0, 3).join(' ')

  if (peopleKeywords) {
    baseQueries.push(`${destination} ${peopleKeywords} 旅行 攻略 注意事项`)
  }

  if (preferenceKeywords) {
    baseQueries.push(`${destination} ${preferenceKeywords} 推荐 路线`)
  }

  if (date) {
    baseQueries.push(`${destination} ${date} 天气 节假日 闭馆 活动 旺季`)
  }

  if (isSelfDriving) {
    baseQueries.push(`${destination} 自驾 停车 限行 拥堵`)
  }

  if (transportPreference?.includes('公共交通')) {
    baseQueries.push(`${destination} 公共交通 地铁 公交 机场 火车站 到市区`)
  }

  if (followUpMessage) {
    baseQueries.unshift(`${destination} ${followUpMessage}`)
  }

  return uniqueItems(baseQueries).slice(0, MAX_QUERIES)
}

function normalizeBochaResults(data, query) {
  const rawResults = data?.webPages?.value || data?.data?.webPages?.value || []
  const seenUrls = new Set()

  return rawResults
    .map((item) => {
      const title = item.name || item.title || ''
      const url = item.url || item.link || ''
      const snippet = item.snippet || item.summary || item.content || ''
      const source = item.siteName || item.source || ''
      const publishedDate = item.datePublished || item.publishedDate || ''

      return {
        title,
        url,
        snippet: snippet.slice(0, 140),
        source,
        publishedDate,
        query,
      }
    })
    .filter((item) => {
      const searchableText = `${item.title} ${item.snippet} ${item.source}`

      if (!item.title || !item.url || seenUrls.has(item.url)) {
        return false
      }

      seenUrls.add(item.url)

      return !hasAnyKeyword(searchableText, LOW_QUALITY_KEYWORDS)
    })
    .sort((a, b) => {
      const aText = `${a.title} ${a.snippet} ${a.source}`
      const bText = `${b.title} ${b.snippet} ${b.source}`
      const aScore = hasAnyKeyword(aText, OFFICIAL_SOURCE_KEYWORDS) ? 1 : 0
      const bScore = hasAnyKeyword(bText, OFFICIAL_SOURCE_KEYWORDS) ? 1 : 0

      return bScore - aScore
    })
    .slice(0, MAX_RESULTS_PER_QUERY)
}

async function searchOneQuery(query) {
  const apiKey = process.env.BOCHA_API_KEY
  const endpoint = process.env.BOCHA_SEARCH_ENDPOINT || DEFAULT_BOCHA_ENDPOINT
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), SEARCH_TIMEOUT_MS)

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query,
        freshness: 'noLimit',
        summary: true,
        count: 4,
      }),
    })

    if (!response.ok) {
      throw new Error(`Bocha search failed with status ${response.status}`)
    }

    return response.json()
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error(`Bocha search timed out after ${SEARCH_TIMEOUT_MS}ms`, {
        cause: error,
      })
    }

    throw error
  } finally {
    clearTimeout(timeout)
  }
}

export async function searchTravelInfo(userInput) {
  if (!process.env.BOCHA_API_KEY) {
    return {
      status: 'disabled',
      statusText: '未启用',
      compactSearchContext: [],
      sources: [],
      diagnostics: {
        totalQueries: 0,
        successfulQueries: 0,
        failedQueries: 0,
        details: [],
      },
      error: null,
    }
  }

  const queries = buildTravelQueries(userInput)

  try {
    const settledResults = await Promise.allSettled(
      queries.map(async (query) => {
        const data = await searchOneQuery(query)
        return {
          query,
          results: normalizeBochaResults(data, query),
        }
      }),
    )

    const diagnosticsDetails = settledResults.map((result, index) => {
      const query = queries[index]

      if (result.status === 'fulfilled') {
        return {
          query,
          status: 'success',
          resultCount: result.value.results.length,
          reason: result.value.results.length ? '' : '接口返回成功，但没有保留到高质量结果。',
        }
      }

      return {
        query,
        status: 'failed',
        resultCount: 0,
        reason: result.reason?.message || '搜索请求失败。',
      }
    })

    const compactSearchContext = settledResults
      .filter((result) => result.status === 'fulfilled')
      .map((result) => result.value)
      .filter((group) => group.results.length > 0)

    const sources = compactSearchContext.flatMap((group) =>
      group.results.map((result) => ({
        title: result.title,
        url: result.url,
        query: group.query,
        snippet: result.snippet,
      })),
    )

    const hasFailures = settledResults.some((result) => result.status === 'rejected')
    const failedQueries = diagnosticsDetails.filter((item) => item.status === 'failed').length
    const successfulQueries = diagnosticsDetails.filter((item) => item.status === 'success').length

    return {
      status: hasFailures ? 'partial' : 'enabled',
      statusText: hasFailures ? '搜索部分失败但继续生成' : '已启用',
      compactSearchContext,
      sources,
      diagnostics: {
        totalQueries: queries.length,
        successfulQueries,
        failedQueries,
        details: diagnosticsDetails,
      },
      error: hasFailures ? '部分搜索请求失败，已使用可用资料继续生成。' : null,
    }
  } catch (error) {
    console.error('Bocha search error:', error.message)

    return {
      status: 'failed',
      statusText: '搜索失败但继续生成',
      compactSearchContext: [],
      sources: [],
      diagnostics: {
        totalQueries: queries.length,
        successfulQueries: 0,
        failedQueries: queries.length,
        details: queries.map((query) => ({
          query,
          status: 'failed',
          resultCount: 0,
          reason: error.message || '搜索请求失败。',
        })),
      },
      error: '联网搜索失败，当前结果可能不含实时信息。',
    }
  }
}
