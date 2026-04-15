import { useState, useEffect } from 'react'
import { Wind, Droplets, Eye, ThermometerSun, ChevronDown } from 'lucide-react'
import { SunIcon, MoonIcon, CloudIcon, BoltIcon } from '@heroicons/react/24/outline'

const LAT = 10.3157
const LON = 123.8854
const DEG = String.fromCharCode(176)

function WeatherIcon({ code, isDay, className = 'w-6 h-6' }) {
  const baseProps = { 'aria-hidden': 'true' }
  if (code === 0) {
    return isDay
      ? <SunIcon className={`${className} text-amber-400`} {...baseProps} />
      : <MoonIcon className={`${className} text-indigo-300`} {...baseProps} />
  }
  if (code <= 2) {
    return (
      <span className="relative inline-flex items-center justify-center flex-shrink-0">
        <CloudIcon className={`${className} text-gray-400`} {...baseProps} />
        {isDay && <SunIcon className="absolute -top-1 -right-1 w-3.5 h-3.5 text-amber-400" {...baseProps} />}
      </span>
    )
  }
  if (code <= 3) return <CloudIcon className={`${className} text-gray-400`} {...baseProps} />
  if (code <= 49) return <CloudIcon className={`${className} text-gray-300`} {...baseProps} />
  if (code <= 84) {
    return (
      <span className="relative inline-flex items-center justify-center flex-shrink-0">
        <CloudIcon className={`${className} text-gray-400`} {...baseProps} />
        <Droplets className="absolute -bottom-1 w-3 h-3 text-sky-400" {...baseProps} />
      </span>
    )
  }
  return <BoltIcon className={`${className} text-yellow-400`} {...baseProps} />
}

function describeWeather(code) {
  if (code === 0) return 'Clear'
  if (code <= 2) return 'Partly Cloudy'
  if (code === 3) return 'Overcast'
  if (code <= 49) return 'Foggy'
  if (code <= 59) return 'Drizzle'
  if (code <= 69) return 'Rain'
  if (code <= 79) return 'Snow'
  if (code <= 84) return 'Rain Showers'
  if (code <= 94) return 'Thunderstorm'
  return 'Storm'
}

export default function WeatherWidget({ onWeatherUpdate }) {
  const [weather, setWeather] = useState(null)
  const [isExpanded, setIsExpanded] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchWeather = async () => {
      try {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,visibility,is_day,precipitation&hourly=precipitation_probability&forecast_days=1&timezone=Asia%2FManila`
        const res = await fetch(url)
        const data = await res.json()
        const c = data.current
        const hourIndex = new Date().getHours()
        const precipProb = data.hourly?.precipitation_probability?.[hourIndex] ?? null
        const w = {
          temp: Math.round(c.temperature_2m),
          feelsLike: Math.round(c.apparent_temperature),
          humidity: c.relative_humidity_2m,
          windSpeed: Math.round(c.wind_speed_10m),
          visibility: Math.round((c.visibility ?? 10000) / 1000),
          precipProb,
          code: c.weather_code,
          isDay: c.is_day === 1,
        }
        setWeather(w)
        onWeatherUpdate?.(w)
      } catch (err) {
        console.error('Weather fetch failed:', err)
      } finally {
        setIsLoading(false)
      }
    }
    fetchWeather()
    const interval = setInterval(fetchWeather, 10 * 60 * 1000)
    return () => clearInterval(interval)
  }, [])

  if (isLoading) {
    return (
      <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-lg px-3 py-2 flex items-center gap-2 border border-white/60">
        <div className="w-4 h-4 rounded-full border-2 border-sky-400 border-t-transparent animate-spin" />
        <span className="text-xs text-gray-500">Loading...</span>
      </div>
    )
  }

  if (!weather) return null

  return (
    <div className="relative z-[1000]">
      {/* Pill */}
      <button
        onClick={() => setIsExpanded(p => !p)}
        className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-lg px-3 py-2 flex items-center gap-2 border border-white/60 hover:bg-white transition-colors"
      >
        <WeatherIcon code={weather.code} isDay={weather.isDay} className="w-5 h-5" />
        <div className="flex items-baseline gap-1.5">
          <span className="text-sm font-bold text-gray-800 leading-none">{weather.temp}{DEG}C</span>
          <span className="text-[10px] text-gray-500 leading-none">{describeWeather(weather.code)}</span>
        </div>
        <ChevronDown className={`w-3 h-3 text-gray-400 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} />
      </button>

      {/* Expanded panel */}
      {isExpanded && (
        <div className="absolute top-full right-0 mt-2 w-56 bg-white/95 backdrop-blur-sm rounded-2xl shadow-xl border border-white/60 overflow-hidden">
          {/* Header row */}
          <div className="flex items-center justify-between px-3 pt-3 pb-2">
            <div>
              <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Cebu City</p>
              <p className="text-2xl font-bold text-gray-800 leading-tight">{weather.temp}{DEG}C</p>
              <p className="text-[11px] text-gray-500">Feels like {weather.feelsLike}{DEG}C</p>
            </div>
            <WeatherIcon code={weather.code} isDay={weather.isDay} className="w-10 h-10" />
          </div>

          <p className="px-3 pb-2 text-xs font-medium text-gray-600">{describeWeather(weather.code)}</p>

          {/* Stats grid */}
          <div className="grid grid-cols-2 gap-x-2 gap-y-2 px-3 pb-3">
            <div className="flex items-center gap-1.5">
              <Droplets className="w-3.5 h-3.5 text-sky-400 flex-shrink-0" />
              <div>
                <p className="text-[10px] text-gray-400">Humidity</p>
                <p className="text-xs font-semibold text-gray-700">{weather.humidity}%</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <Wind className="w-3.5 h-3.5 text-sky-400 flex-shrink-0" />
              <div>
                <p className="text-[10px] text-gray-400">Wind</p>
                <p className="text-xs font-semibold text-gray-700">{weather.windSpeed} km/h</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <ThermometerSun className="w-3.5 h-3.5 text-orange-400 flex-shrink-0" />
              <div>
                <p className="text-[10px] text-gray-400">Rain chance</p>
                <p className="text-xs font-semibold text-gray-700">{weather.precipProb ?? '--'}%</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 text-sky-400 flex-shrink-0" />
              <div>
                <p className="text-[10px] text-gray-400">Visibility</p>
                <p className="text-xs font-semibold text-gray-700">{weather.visibility} km</p>
              </div>
            </div>
          </div>

          {/* PAGASA link */}
          <a
            href="https://www.pagasa.dost.gov.ph/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-3 py-2.5 border-t border-gray-100 hover:bg-sky-50 transition-colors group"
          >
            <svg className="w-3.5 h-3.5 text-sky-500 flex-shrink-0" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/>
            </svg>
            <div>
              <p className="text-[11px] font-semibold text-sky-600 group-hover:text-sky-700 leading-none">PAGASA</p>
              <p className="text-[10px] text-gray-400 leading-none mt-0.5">Typhoon & weather advisories</p>
            </div>
          </a>
        </div>
      )}
    </div>
  )
}
