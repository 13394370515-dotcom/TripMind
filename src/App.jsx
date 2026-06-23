import { useEffect, useMemo, useState } from 'react'
import './App.css'

const preferenceOptions = [
  '历史文化',
  '城市漫游',
  '自然风景',
  '美食探索',
  '博物馆/展览',
  '购物商圈',
  '夜生活',
  '小众路线',
  '经典必打卡',
  '亲子体验',
  '当地生活体验',
  '宗教建筑/古迹',
  '海边/山景/公园',
  '其他',
]

const specialNeedOptions = ['无特殊要求', '老人少走路', '儿童友好', '无障碍', '不能太累', '需要拍照出片', '需要安全稳妥', '其他']
const tasteOptions = ['无特殊要求', '清淡', '能吃辣', '不能吃辣', '海鲜', '当地特色', '网红餐厅', '家庭友好', '性价比优先', '其他']
const dietaryOptions = ['无特殊要求', '素食', '清真', '海鲜过敏', '少油少辣', '老人小孩友好', '其他']
const hotelTypeOptions = ['暂不确定', '经济型', '舒适型', '精品酒店', '高端酒店', '民宿', '公寓', '其他']

const initialForm = {
  destination: '',
  departure: '',
  days: 3,
  date: '',
  budgetAmount: '',
  budgetLevel: '暂不确定',
  peopleCount: 2,
  relation: '暂不确定',
  relationOther: '',
  ageGroup: '暂不确定',
  specialNeeds: ['无特殊要求'],
  specialNeedsOther: '',
  preferences: [],
  preferencesOther: '',
  pace: '适中',
  singleWalkTime: '暂不确定',
  dailyWalkTime: '暂不确定',
  transportPreference: '暂不确定',
  transportOther: '',
  isSelfDriving: false,
  needsParking: false,
  scenicTransport: false,
  tastes: ['无特殊要求'],
  tastesOther: '',
  diningBudget: '中',
  dietaryRestrictions: ['无特殊要求'],
  dietaryOther: '',
  hotelBudgetLevel: '暂不确定',
  stayAreaPreference: '暂不确定',
  stayAreaOther: '',
  hotelTypes: ['暂不确定'],
  hotelTypesOther: '',
}

const loadingLines = [
  '正在把城市摊开，找一条顺路又好玩的线。',
  '正在翻找景点、餐厅和住宿线索。',
  '正在避开绕路，把每天的节奏调顺一点。',
  '正在把复杂信息整理成一份好读的行程。',
]

function updateExclusiveList(values, option, neutralOptions = ['无特殊要求', '暂不确定']) {
  const isNeutral = neutralOptions.includes(option)

  if (values.includes(option)) {
    return values.filter((item) => item !== option)
  }

  if (isNeutral) {
    return [option]
  }

  return [...values.filter((item) => !neutralOptions.includes(item)), option]
}

function Field({ label, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  )
}

function SelectField({ label, value, options, onChange }) {
  return (
    <Field label={label}>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </Field>
  )
}

function ChipGroup({ options, values, onChange }) {
  return (
    <div className="chip-grid">
      {options.map((option) => (
        <button
          className={values.includes(option) ? 'chip selected' : 'chip'}
          key={option}
          onClick={() => onChange(updateExclusiveList(values, option))}
          type="button"
        >
          {option}
        </button>
      ))}
    </div>
  )
}

function OtherInput({ show, value, onChange, placeholder }) {
  if (!show) return null

  return (
    <input
      className="other-input"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
    />
  )
}

function HeroSection() {
  return (
    <section className="hero-section">
      <div className="hero-copy">
        <p className="eyebrow">TripMind AI Planner</p>
        <h1>TripMind AI 自由行规划助手</h1>
        <p>
          不是简单问答，而是一份可执行的旅行计划。联网检索景点、餐饮、住宿与路线线索，再结合你的同行人、预算、步行强度和交通偏好生成方案。
        </p>
        <div className="hero-tags">
          <span>联网检索</span>
          <span>路线顺序</span>
          <span>餐饮住宿</span>
          <span>核实提醒</span>
        </div>
      </div>
      <div className="route-card" aria-hidden="true">
        <div className="route-line"></div>
        <span className="route-dot dot-a"></span>
        <span className="route-dot dot-b"></span>
        <span className="route-dot dot-c"></span>
        <div className="route-note note-a">景点</div>
        <div className="route-note note-b">餐饮</div>
        <div className="route-note note-c">住宿</div>
      </div>
    </section>
  )
}

function TripForm({ form, onSubmit, updateForm, compact = false, onCancel }) {
  return (
    <form className={compact ? 'trip-form compact' : 'trip-form'} onSubmit={onSubmit}>
      <section className="form-card core-card">
        <div className="section-title">
          <span>01</span>
          <h2>先确定旅行骨架</h2>
        </div>
        <div className="core-grid">
          <Field label="目的地 *">
            <input
              required
              value={form.destination}
              onChange={(event) => updateForm('destination', event.target.value)}
              placeholder="例如：杭州、成都、东京"
            />
          </Field>
          <Field label="旅行天数 *">
            <select value={form.days} onChange={(event) => updateForm('days', event.target.value)}>
              {[1, 2, 3, 4, 5, 6, 7].map((day) => (
                <option key={day} value={day}>
                  {day} 天
                </option>
              ))}
            </select>
          </Field>
          <Field label="出行日期">
            <input type="date" value={form.date} onChange={(event) => updateForm('date', event.target.value)} />
          </Field>
          <SelectField
            label="同行人"
            value={form.relation}
            onChange={(value) => updateForm('relation', value)}
            options={['暂不确定', '独自旅行', '情侣', '朋友', '家庭亲子', '带父母', '团队团建', '同学出游', '其他']}
          />
          <SelectField
            label="预算档位"
            value={form.budgetLevel}
            onChange={(value) => updateForm('budgetLevel', value)}
            options={['暂不确定', '经济', '适中', '舒适', '高端']}
          />
          <SelectField
            label="旅行强度"
            value={form.pace}
            onChange={(value) => updateForm('pace', value)}
            options={['轻松', '适中', '紧凑', '暂不确定']}
          />
        </div>
        <OtherInput
          show={form.relation === '其他'}
          value={form.relationOther}
          onChange={(value) => updateForm('relationOther', value)}
          placeholder="简单说明同行人情况"
        />
      </section>

      <details className="advanced-panel" open={compact}>
        <summary>高级偏好</summary>
        <div className="advanced-grid">
          <section className="form-card">
            <div className="section-title">
              <span>02</span>
              <h2>人员与节奏</h2>
            </div>
            <div className="mini-grid">
              <Field label="出行人数">
                <input
                  min="1"
                  type="number"
                  value={form.peopleCount}
                  onChange={(event) => updateForm('peopleCount', event.target.value)}
                />
              </Field>
              <SelectField
                label="年龄结构"
                value={form.ageGroup}
                onChange={(value) => updateForm('ageGroup', value)}
                options={['暂不确定', '年轻人', '带小孩', '带老人', '混合人群']}
              />
              <SelectField
                label="单段步行"
                value={form.singleWalkTime}
                onChange={(value) => updateForm('singleWalkTime', value)}
                options={['暂不确定', '10 分钟以内', '20 分钟以内', '30 分钟以内', '可以较长步行']}
              />
              <SelectField
                label="每日总步行"
                value={form.dailyWalkTime}
                onChange={(value) => updateForm('dailyWalkTime', value)}
                options={['暂不确定', '1 小时以内', '2 小时以内', '3 小时以内', '无所谓']}
              />
            </div>
            <p className="field-caption">特殊需求</p>
            <ChipGroup
              options={specialNeedOptions}
              values={form.specialNeeds}
              onChange={(value) => updateForm('specialNeeds', value)}
            />
            <OtherInput
              show={form.specialNeeds.includes('其他')}
              value={form.specialNeedsOther}
              onChange={(value) => updateForm('specialNeedsOther', value)}
              placeholder="补充特殊需求"
            />
          </section>

          <section className="form-card">
            <div className="section-title">
              <span>03</span>
              <h2>怎么玩</h2>
            </div>
            <ChipGroup
              options={preferenceOptions}
              values={form.preferences}
              onChange={(value) => updateForm('preferences', value)}
            />
            <OtherInput
              show={form.preferences.includes('其他')}
              value={form.preferencesOther}
              onChange={(value) => updateForm('preferencesOther', value)}
              placeholder="写下你想补充的玩法"
            />
          </section>

          <section className="form-card">
            <div className="section-title">
              <span>04</span>
              <h2>怎么移动</h2>
            </div>
            <SelectField
              label="交通偏好"
              value={form.transportPreference}
              onChange={(value) => updateForm('transportPreference', value)}
              options={['暂不确定', '优先公共交通', '优先打车', '公共交通 + 打车结合', '想体验当地特色交通', '尽量少换乘', '可以接受较长通勤换取更好体验', '其他']}
            />
            <OtherInput
              show={form.transportPreference === '其他'}
              value={form.transportOther}
              onChange={(value) => updateForm('transportOther', value)}
              placeholder="补充交通偏好"
            />
            <div className="toggle-row">
              <label><input checked={form.isSelfDriving} onChange={(event) => updateForm('isSelfDriving', event.target.checked)} type="checkbox" /> 自驾</label>
              <label><input checked={form.needsParking} onChange={(event) => updateForm('needsParking', event.target.checked)} type="checkbox" /> 停车信息</label>
              <label><input checked={form.scenicTransport} onChange={(event) => updateForm('scenicTransport', event.target.checked)} type="checkbox" /> 沿途风景</label>
            </div>
          </section>

          <section className="form-card">
            <div className="section-title">
              <span>05</span>
              <h2>吃什么</h2>
            </div>
            <SelectField
              label="餐饮预算"
              value={form.diningBudget}
              onChange={(value) => updateForm('diningBudget', value)}
              options={['低', '中', '高', '暂不确定']}
            />
            <p className="field-caption">口味</p>
            <ChipGroup options={tasteOptions} values={form.tastes} onChange={(value) => updateForm('tastes', value)} />
            <OtherInput
              show={form.tastes.includes('其他')}
              value={form.tastesOther}
              onChange={(value) => updateForm('tastesOther', value)}
              placeholder="补充口味偏好"
            />
            <p className="field-caption">忌口</p>
            <ChipGroup
              options={dietaryOptions}
              values={form.dietaryRestrictions}
              onChange={(value) => updateForm('dietaryRestrictions', value)}
            />
            <OtherInput
              show={form.dietaryRestrictions.includes('其他')}
              value={form.dietaryOther}
              onChange={(value) => updateForm('dietaryOther', value)}
              placeholder="补充忌口"
            />
          </section>

          <section className="form-card">
            <div className="section-title">
              <span>06</span>
              <h2>住哪里</h2>
            </div>
            <div className="mini-grid">
              <SelectField
                label="住宿预算"
                value={form.hotelBudgetLevel}
                onChange={(value) => updateForm('hotelBudgetLevel', value)}
                options={['暂不确定', '经济', '适中', '舒适', '高端']}
              />
              <SelectField
                label="偏好区域"
                value={form.stayAreaPreference}
                onChange={(value) => updateForm('stayAreaPreference', value)}
                options={['暂不确定', '市中心', '景点附近', '交通枢纽附近', '安静区域', '海边/河边/景观区域', '其他']}
              />
            </div>
            <OtherInput
              show={form.stayAreaPreference === '其他'}
              value={form.stayAreaOther}
              onChange={(value) => updateForm('stayAreaOther', value)}
              placeholder="补充住宿区域偏好"
            />
            <p className="field-caption">酒店类型</p>
            <ChipGroup
              options={hotelTypeOptions}
              values={form.hotelTypes}
              onChange={(value) => updateForm('hotelTypes', value)}
            />
            <OtherInput
              show={form.hotelTypes.includes('其他')}
              value={form.hotelTypesOther}
              onChange={(value) => updateForm('hotelTypesOther', value)}
              placeholder="补充酒店类型偏好"
            />
          </section>
        </div>
      </details>

      <div className="form-actions">
        {onCancel ? <button className="ghost-button" onClick={onCancel} type="button">取消</button> : null}
        <button className="primary-button" type="submit">
          {compact ? '保存并重新生成' : '生成自由行计划'}
        </button>
      </div>
    </form>
  )
}

function LoadingGame() {
  const [step, setStep] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => {
      setStep((value) => (value + 1) % loadingLines.length)
    }, 4400)

    return () => clearInterval(timer)
  }, [])

  return (
    <section className="loading-stage">
      <div className="loading-shell">
        <div className="loading-copy">
          <p className="eyebrow">TripMind is routing</p>
          <h2>{loadingLines[step]}</h2>
          <p>很快给你一份能直接出发的计划。</p>
        </div>
        <div className="scenic-board" aria-hidden="true">
          <div className="scenic-sky"></div>
          <div className="scenic-path"></div>
          <div className="route-snake">
            <span></span>
            <span></span>
            <span></span>
            <span></span>
            <span></span>
          </div>
          <div className="scenery courtyard"></div>
          <div className="scenery tree"></div>
          <div className="scenery river"></div>
          <div className="scenery bridge"></div>
          <div className="scenery hill"></div>
          <div className="scenery pavilion"></div>
        </div>
      </div>
    </section>
  )
}

function TextList({ items }) {
  if (!items?.length) return null
  return (
    <ul className="text-list">
      {items.map((item, index) => (
        <li key={`${item}-${index}`}>{item}</li>
      ))}
    </ul>
  )
}

function buildCopyText(result) {
  if (!result) return ''
  if (result.parseFailed) return '本次行程没有整理完整，请重新生成一次。'

  const lines = []
  const summary = result.summary || {}
  lines.push(`TripMind 行程简版：${summary.destination || ''}`)
  lines.push(`适合人群：${summary.suitableFor || '未提供'}`)
  lines.push(`旅行节奏：${summary.pace || '未提供'}`)
  lines.push(`预算粗估：${summary.budgetOverview || '建议以实际平台为准'}`)
  lines.push('')

  ;(result.dailyPlans || []).forEach((day) => {
    lines.push(`Day ${day.day}：${day.theme || ''}`)
    ;['morning', 'afternoon', 'evening'].forEach((period) => {
      const label = { morning: '上午', afternoon: '下午', evening: '晚上' }[period]
      const block = day.schedule?.[period]
      if (!block) return
      lines.push(`${label}：${(block.items || []).map((item) => item.name || item.type).filter(Boolean).join('、')}（${block.duration || '时长待定'}）`)
    })
    lines.push(`午餐：${day.food?.lunch?.area || '按附近区域选择'}`)
    lines.push(`晚餐：${day.food?.dinner?.area || '按附近区域选择'}`)
    lines.push('')
  })

  lines.push(`需要核实：${(result.verificationChecklist || []).join('；')}`)
  return lines.join('\n')
}

function CompactItinerary({ text }) {
  const [copied, setCopied] = useState(false)

  async function copyText() {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 1600)
  }

  return (
    <section className="panel-card compact-itinerary">
      <div className="panel-heading">
        <h3>精简版</h3>
        <button className="ghost-button" onClick={copyText} type="button">{copied ? '已复制' : '复制'}</button>
      </div>
      <textarea readOnly value={text} />
    </section>
  )
}

function ScheduleBlock({ label, block }) {
  if (!block) return null
  return (
    <div className="schedule-block">
      <div className="schedule-title">
        <strong>{label}</strong>
        <span>{block.duration}</span>
      </div>
      {(block.items || []).map((item, index) => (
        <article className="spot-card" key={`${item.name}-${index}`}>
          <h4>{item.name || item.type || '行程点位'}</h4>
          <p>{item.reason}</p>
          <dl>
            <div><dt>建议时长</dt><dd>{item.estimatedVisitDuration || '建议出发前核实'}</dd></div>
            <div><dt>预约购票</dt><dd>{item.ticketOrReservationNote || '建议出发前核实'}</dd></div>
            <div><dt>开放提醒</dt><dd>{item.openingHoursNote || '建议出发前核实'}</dd></div>
            <div><dt>适合人群</dt><dd>{item.suitableFor || '按实际同行人调整'}</dd></div>
            <div><dt>拍照雨天</dt><dd>{item.photoFriendly || '需判断'} / {item.rainFriendly || '需判断'}</dd></div>
          </dl>
        </article>
      ))}
    </div>
  )
}

function ItineraryDetail({ result }) {
  if (result.parseFailed) {
    return (
      <section className="panel-card empty-state">
        <h3>行程没有整理完整</h3>
        <p>这次生成内容没有成功转换成可读行程，请点击“重新生成”。</p>
      </section>
    )
  }

  return (
    <section className="itinerary-list">
      {(result.dailyPlans || []).map((day, index) => (
        <details className="day-card" id={`day-${day.day}`} key={day.day} open={index === 0}>
          <summary>
            <span>Day {day.day}</span>
            <strong>{day.theme}</strong>
            <em>{day.walkingIntensity}</em>
          </summary>
          <p className="muted">预计总步行：{day.estimatedTotalWalkingTime}</p>
          <ScheduleBlock label="上午" block={day.schedule?.morning} />
          <ScheduleBlock label="下午" block={day.schedule?.afternoon} />
          <ScheduleBlock label="晚上" block={day.schedule?.evening} />
          <div className="info-grid">
            <section>
              <h4>交通</h4>
              {(day.transport || []).map((item, itemIndex) => (
                <div className="mini-card" key={`${item.from}-${itemIndex}`}>
                  <strong>{item.from} → {item.to}</strong>
                  <p>{item.method} · {item.estimatedTime}</p>
                  <span>{item.transferComplexity}</span>
                </div>
              ))}
            </section>
            <section>
              <h4>餐饮</h4>
              <div className="mini-card">
                <strong>午餐</strong>
                <p>{day.food?.lunch?.area}</p>
                <span>{day.food?.lunch?.tasteNotes}</span>
              </div>
              <div className="mini-card">
                <strong>晚餐</strong>
                <p>{day.food?.dinner?.area}</p>
                <span>{day.food?.dinner?.tasteNotes}</span>
              </div>
            </section>
          </div>
          <TextList items={[...(day.tips || []), ...(day.needToVerify || [])]} />
        </details>
      ))}
    </section>
  )
}

function SourcesPanel({ result }) {
  return (
    <details className="panel-card sources-panel">
      <summary>参考来源</summary>
      <div className="source-list">
        {(result.sources || []).map((source, index) => (
          <a href={source.url} key={`${source.url}-${index}`} rel="noreferrer" target="_blank">
            <strong>{source.title}</strong>
            <span>{source.query}</span>
            <p>{source.snippet}</p>
          </a>
        ))}
      </div>
    </details>
  )
}

function VerificationChecklist({ items }) {
  return (
    <section className="panel-card verify-card">
      <h3>出发前核实</h3>
      <TextList items={items} />
    </section>
  )
}

function TripSummarySidebar({ form, result, onEdit, onRegenerate, onCopy }) {
  const summary = result.summary || {}
  return (
    <aside className="summary-sidebar">
      <div className="sidebar-card">
        <p className="eyebrow">Current plan</p>
        <h2>{summary.destination || form.destination || '目的地'}</h2>
        <div className="sidebar-facts">
          <span>{summary.days || form.days} 天</span>
          <span>{form.peopleCount} 人</span>
          <span>{form.budgetLevel}</span>
          <span>{form.pace}</span>
        </div>
        <p>{summary.routeLogic}</p>
        <div className="sidebar-actions">
          <button className="ghost-button" onClick={onEdit} type="button">修改需求</button>
          <button className="ghost-button" onClick={onRegenerate} type="button">重新生成</button>
          <button className="ghost-button" onClick={onCopy} type="button">复制简版</button>
        </div>
      </div>
      <nav className="sidebar-card day-nav">
        <h3>每日目录</h3>
        {(result.dailyPlans || []).map((day) => (
          <a href={`#day-${day.day}`} key={day.day}>Day {day.day} · {day.theme}</a>
        ))}
      </nav>
    </aside>
  )
}

function EditPreferencesDrawer({ open, form, onClose, onSubmit, updateForm }) {
  if (!open) return null
  return (
    <div className="drawer-backdrop">
      <div className="drawer">
        <div className="drawer-heading">
          <h2>修改旅行需求</h2>
          <button className="ghost-button" onClick={onClose} type="button">关闭</button>
        </div>
        <TripForm compact form={form} updateForm={updateForm} onSubmit={onSubmit} onCancel={onClose} />
      </div>
    </div>
  )
}

function ResultWorkspace({ form, result, onEdit, onRegenerate, copyText }) {
  async function copyCompact() {
    await navigator.clipboard.writeText(copyText)
  }

  if (!result) return null
  const summary = result.summary || {}

  return (
    <section className="workspace">
      <div className="workspace-top">
        <div>
          <p className="eyebrow">Trip workspace</p>
          <h2>{summary.destination || form.destination} · {summary.days || form.days} 天</h2>
        </div>
      </div>
      <div className="workspace-grid">
        <TripSummarySidebar form={form} result={result} onEdit={onEdit} onRegenerate={onRegenerate} onCopy={copyCompact} />
        <main className="workspace-main">
          <section className="panel-card overview-card">
            <h3>方案概览</h3>
            <div className="overview-grid">
              <div><span>适合人群</span><strong>{summary.suitableFor}</strong></div>
              <div><span>旅行节奏</span><strong>{summary.pace}</strong></div>
              <div><span>预算粗估</span><strong>{summary.budgetOverview}</strong></div>
            </div>
            <p>{summary.routeLogic}</p>
            <p className="muted">{summary.reliabilityNote}</p>
          </section>
          <CompactItinerary text={copyText} />
          <ItineraryDetail result={result} />
          <section className="panel-card">
            <h3>住宿与预算</h3>
            <div className="info-grid">
              {(result.hotelAdvice?.recommendedAreas || []).map((area, index) => (
                <div className="mini-card" key={`${area.area}-${index}`}>
                  <strong>{area.area}</strong>
                  <p>{area.reason}</p>
                  <span>{area.budgetNote}</span>
                </div>
              ))}
            </div>
            <TextList items={result.hotelAdvice?.notes} />
            <TextList items={result.budgetEstimate?.notes} />
          </section>
          <VerificationChecklist items={result.verificationChecklist} />
          <SourcesPanel result={result} />
        </main>
      </div>
    </section>
  )
}

function normalizeFormForSubmit(form) {
  return {
    ...form,
    destination: form.destination.trim(),
    days: Number(form.days),
    peopleCount: Number(form.peopleCount),
  }
}

function getFriendlyRequestError(error) {
  if (error.name === 'AbortError') {
    return '这次规划花的时间有点久。请稍后重试，或先减少旅行天数/偏好数量。'
  }

  if (error instanceof TypeError || error.message === 'Failed to fetch') {
    return '连接中断了。免费服务首次唤醒或生成时间过长时可能发生，请稍后再试一次。'
  }

  return error.message || '生成行程失败，请稍后重试。'
}

function App() {
  const [form, setForm] = useState(initialForm)
  const [result, setResult] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const copyText = useMemo(() => buildCopyText(result), [result])
  const isLoadingPreview = new URLSearchParams(window.location.search).get('preview') === 'loading'

  function updateForm(key, value) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setIsLoading(true)
    setError('')
    setDrawerOpen(false)
    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), 100000)

    try {
      const response = await fetch('/api/trips', {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(normalizeFormForSubmit(form)),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || '生成行程失败，请稍后重试。')
      setResult(data)
    } catch (requestError) {
      setError(getFriendlyRequestError(requestError))
    } finally {
      window.clearTimeout(timeout)
      setIsLoading(false)
    }
  }

  return (
    <main className={result ? 'app workspace-app' : 'app'}>
      {isLoadingPreview ? <LoadingGame /> : null}

      {!isLoadingPreview && !result && !isLoading ? (
        <>
          <HeroSection />
          {error ? <p className="error page-error">{error}</p> : null}
          <TripForm form={form} updateForm={updateForm} onSubmit={handleSubmit} />
        </>
      ) : null}

      {!isLoadingPreview && isLoading ? <LoadingGame /> : null}

      {!isLoadingPreview && !isLoading && result ? (
        <>
          <ResultWorkspace
            form={form}
            result={result}
            copyText={copyText}
            onEdit={() => setDrawerOpen(true)}
            onRegenerate={(event) => handleSubmit(event)}
          />
          <EditPreferencesDrawer
            open={drawerOpen}
            form={form}
            updateForm={updateForm}
            onClose={() => setDrawerOpen(false)}
            onSubmit={handleSubmit}
          />
        </>
      ) : null}
    </main>
  )
}

export default App
