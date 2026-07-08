import { useCallback, useEffect, useRef, useState } from 'react'
import type { WeatherConfig, WeatherData } from '../../types/board'
import WidgetCard from './WidgetCard'
import { Cloud, Sun, CloudRain, CloudSnow, CloudLightning, Droplets, Wind, Loader2, Settings2, MapPin, RefreshCw } from 'lucide-react'

interface WeatherWidgetProps {
  config: WeatherConfig
  onConfigChange: (config: WeatherConfig) => void
  onRemove?: () => void
  locked?: boolean
}

function getWeatherIcon(desc: string, size = 32) {
  const d = desc.toLowerCase()
  if (d.includes('sun') || d.includes('clear')) return <Sun size={size} strokeWidth={1.5} />
  if (d.includes('rain') || d.includes('drizzle') || d.includes('shower')) return <CloudRain size={size} strokeWidth={1.5} />
  if (d.includes('snow')) return <CloudSnow size={size} strokeWidth={1.5} />
  if (d.includes('thunder')) return <CloudLightning size={size} strokeWidth={1.5} />
  return <Cloud size={size} strokeWidth={1.5} />
}

function getWeatherTheme(desc: string) {
  const d = desc.toLowerCase()
  if (d.includes('sun') || d.includes('clear')) return {
    bg: 'from-amber-400 via-orange-400 to-yellow-300',
    accent: 'bg-white/20',
    glow: 'bg-yellow-200/30',
  }
  if (d.includes('rain') || d.includes('drizzle') || d.includes('shower')) return {
    bg: 'from-slate-600 via-blue-600 to-indigo-500',
    accent: 'bg-white/15',
    glow: 'bg-blue-300/20',
  }
  if (d.includes('snow')) return {
    bg: 'from-blue-300 via-indigo-300 to-slate-300',
    accent: 'bg-white/25',
    glow: 'bg-white/30',
  }
  if (d.includes('thunder')) return {
    bg: 'from-slate-800 via-purple-700 to-indigo-700',
    accent: 'bg-white/10',
    glow: 'bg-purple-400/20',
  }
  return {
    bg: 'from-sky-400 via-blue-400 to-cyan-400',
    accent: 'bg-white/20',
    glow: 'bg-cyan-200/30',
  }
}

// 30 分钟自动刷新间隔
const AUTO_REFRESH_INTERVAL = 30 * 60 * 1000
// 数据过期阈值（超过 10 分钟视为需要刷新）
const STALE_THRESHOLD = 10 * 60 * 1000

export default function WeatherWidget({ config, onConfigChange, onRemove, locked }: WeatherWidgetProps) {
  const [cityInput, setCityInput] = useState(config.city || '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showSettings, setShowSettings] = useState(false)
  const timerRef = useRef<ReturnType<typeof setInterval>>()
  const mountedRef = useRef(true)

  const fetchWeather = useCallback(async (city: string, silent = false) => {
    if (!city.trim() || !window.electronAPI) return
    if (!silent) setLoading(true)
    setError('')
    try {
      const data = await window.electronAPI.fetchWeather(city.trim()) as WeatherData
      if (!mountedRef.current) return
      onConfigChange({
        ...config,
        city: city.trim(),
        data,
        lastFetched: new Date().toISOString(),
      })
      setShowSettings(false)
    } catch {
      if (!mountedRef.current) return
      if (!silent) setError('获取失败，请检查城市名')
    } finally {
      if (mountedRef.current && !silent) setLoading(false)
    }
  }, [config, onConfigChange])

  // 组件挂载时：如果已配置城市且数据过期，自动刷新
  useEffect(() => {
    mountedRef.current = true
    if (config.city && window.electronAPI) {
      const isStale = !config.lastFetched ||
        (Date.now() - new Date(config.lastFetched).getTime()) > STALE_THRESHOLD
      if (isStale) {
        void fetchWeather(config.city, true)
      }
    }
    return () => { mountedRef.current = false }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // 定时刷新
  useEffect(() => {
    if (config.city && window.electronAPI) {
      timerRef.current = setInterval(() => {
        void fetchWeather(config.city, true)
      }, AUTO_REFRESH_INTERVAL)
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [config.city, fetchWeather])

  // 未配置城市
  if (!config.city || !config.data) {
    return (
      <WidgetCard title="天气" onRemove={onRemove} locked={locked}>
        <div className="flex h-full flex-col items-center justify-center gap-3 py-4">
          <div className="relative">
            <div className="absolute -inset-3 rounded-full bg-amber-100/60 blur-md dark:bg-amber-500/20" />
            <Sun size={40} className="relative text-amber-400" strokeWidth={1.5} />
          </div>
          <div className="text-center">
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">设置天气城市</p>
            <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-400">支持中文（上海）或英文（Shanghai）</p>
          </div>
          <div className="flex w-full max-w-[240px] gap-2">
            <input
              value={cityInput}
              onChange={(e) => setCityInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchWeather(cityInput)}
              placeholder="例如：上海"
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm outline-none transition-all focus:border-amber-400 focus:bg-white focus:shadow-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-amber-500 dark:focus:ring-2 dark:focus:ring-amber-500/25"
            />
            <button
              onClick={() => fetchWeather(cityInput)}
              disabled={loading}
              className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-3 py-1.5 text-sm font-medium text-white shadow-sm transition-all hover:shadow-md disabled:opacity-50 dark:text-slate-950"
            >
              {loading ? <Loader2 size={14} className="animate-spin" /> : '查询'}
            </button>
          </div>
          {error && <p className="text-xs text-rose-500 dark:text-rose-400">{error}</p>}
        </div>
      </WidgetCard>
    )
  }

  const { data } = config
  const theme = getWeatherTheme(data.description)

  return (
    <WidgetCard transparent onRemove={onRemove} locked={locked} title="">
      <div className={`relative flex h-full flex-col overflow-hidden rounded-2xl bg-gradient-to-br ${theme.bg} text-white`}>
        {/* 背景装饰 */}
        <div className={`absolute -right-6 -top-6 h-24 w-24 rounded-full ${theme.glow} blur-2xl`} />

        {/* 主区域：温度 + 图标 */}
        <div className="relative flex flex-1 items-center justify-between px-4 pt-4 pb-2">
          <div>
            <div className="flex items-baseline">
              <span className="text-4xl font-extralight tracking-tighter leading-none">{data.temperature}</span>
              <span className="text-lg font-light opacity-60">°C</span>
            </div>
            <div className="mt-1 text-xs font-medium opacity-85">{data.description}</div>
            <div className="mt-0.5 flex items-center gap-1 text-[11px] opacity-50">
              <MapPin size={9} />
              <span>{config.city}</span>
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            <div className="opacity-85 drop-shadow-lg">{getWeatherIcon(data.description, 36)}</div>
            <div className="flex items-center gap-2 text-[10px]">
              <span className={`flex items-center gap-0.5 rounded-full ${theme.accent} px-1.5 py-0.5`}>
                <Droplets size={9} />{data.humidity}%
              </span>
              <span className={`flex items-center gap-0.5 rounded-full ${theme.accent} px-1.5 py-0.5`}>
                <Wind size={9} />{data.wind}km/h
              </span>
            </div>
          </div>
        </div>

        {/* 三日预报 - 紧凑横排 */}
        {data.forecast && data.forecast.length > 0 && (
          <div className={`relative mx-3 mb-2 flex rounded-lg ${theme.accent} px-1 py-1.5`}>
            {data.forecast.map((day) => (
              <div key={day.date} className="flex flex-1 flex-col items-center gap-0.5">
                <span className="text-[9px] font-medium opacity-60">{day.date.slice(5)}</span>
                <span className="opacity-75">{getWeatherIcon(day.description, 14)}</span>
                <span className="text-[10px]">
                  <span className="font-medium">{day.high}°</span>
                  <span className="opacity-40"> / </span>
                  <span className="opacity-60">{day.low}°</span>
                </span>
              </div>
            ))}
          </div>
        )}

        {/* 底栏 */}
        <div className="relative flex items-center justify-between border-t border-white/15 px-3 py-1.5">
          <span className="text-[9px] opacity-35">
            {config.lastFetched
              ? new Date(config.lastFetched).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) + ' 更新'
              : ''}
          </span>
          <div className="flex items-center gap-1">
            {!locked && (
              <button
                onClick={() => { setShowSettings(!showSettings); setCityInput(config.city) }}
                className="rounded-full p-0.5 opacity-40 transition-opacity hover:bg-white/10 hover:opacity-90"
              >
                <Settings2 size={11} />
              </button>
            )}
            <button
              onClick={() => fetchWeather(config.city)}
              disabled={loading}
              className="rounded-full p-0.5 opacity-40 transition-opacity hover:bg-white/10 hover:opacity-90"
            >
              <RefreshCw size={11} className={loading ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>

        {/* 设置浮层 */}
        {showSettings && (
          <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-black/50 backdrop-blur-sm dark:bg-black/60" onClick={() => setShowSettings(false)}>
            <div className="mx-4 w-full max-w-[260px] rounded-2xl bg-white p-4 shadow-2xl dark:bg-slate-800 dark:shadow-2xl dark:shadow-black/50" onClick={(e) => e.stopPropagation()}>
              <p className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-300">更换城市</p>
              <div className="flex gap-2">
                <input
                  value={cityInput}
                  onChange={(e) => setCityInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && fetchWeather(cityInput)}
                  placeholder="例如：上海"
                  autoFocus
                  className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-800 outline-none transition-all focus:border-amber-400 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-amber-500 dark:focus:ring-2 dark:focus:ring-amber-500/25"
                />
                <button
                  onClick={() => fetchWeather(cityInput)}
                  disabled={loading}
                  className="rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50 dark:text-slate-950"
                >
                  {loading ? <Loader2 size={14} className="animate-spin" /> : '确定'}
                </button>
              </div>
              {error && <p className="mt-2 text-xs text-rose-500 dark:text-rose-400">{error}</p>}
            </div>
          </div>
        )}
      </div>
    </WidgetCard>
  )
}
