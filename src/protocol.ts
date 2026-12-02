import type { Bot } from '@satorijs/core'
import type { OneBotProtocol, OneBotProtocolSetting } from './config'
import type { Logger } from './logger'
import { callOneBot } from './onebot'

/** 识别不出实现时沿用的协议。 */
export const FALLBACK_PROTOCOL: OneBotProtocol = 'napcat'

/** 读取版本信息失败后，隔这么久再重新识别。 */
const DETECT_RETRY_MS = 60_000

// 按包含关系匹配，不区分大小写：同一实现的 app_name 在不同版本里带有不同前后缀。
const APP_NAME_PATTERNS: readonly (readonly [OneBotProtocol, RegExp])[] = [
  ['snowluma', /snowluma/i],
  ['napcat', /napcat/i],
  ['llbot', /llonebot|lucky\s*lillia|llbot/i],
]

/** 由 `get_version_info` 的 `app_name` 判断 OneBot 实现，识别不出时返回 undefined。 */
export function detectProtocol(appName: string): OneBotProtocol | undefined {
  return APP_NAME_PATTERNS.find(([, pattern]) => pattern.test(appName))?.[0]
}

/**
 * 按机器人取实际使用的 OneBot 实现；手动指定时直接返回配置值。
 * 自动识别的结果按 selfId 缓存，同一机器人并发的首次调用共用一次 `get_version_info`；
 * 读取失败先按回退协议处理，冷却后再重新识别。
 */
export function createProtocolResolver(setting: OneBotProtocolSetting, log: Logger) {
  const detected = new Map<string, { protocol: Promise<OneBotProtocol>, retryAt?: number }>()

  const detect = async (bot: Bot): Promise<OneBotProtocol> => {
    let appName: string
    try {
      const data = await callOneBot(bot, 'get_version_info', {})
      const value = typeof data === 'object' && data !== null ? (data as Record<string, unknown>).app_name : undefined
      appName = typeof value === 'string' ? value : ''
    } catch (error) {
      const entry = detected.get(bot.selfId)
      if (entry) entry.retryAt = Date.now() + DETECT_RETRY_MS
      log.debug('bot %s version info unavailable, using %s: %s', bot.selfId, FALLBACK_PROTOCOL, error instanceof Error ? error.message : String(error))
      return FALLBACK_PROTOCOL
    }
    const protocol = detectProtocol(appName)
    if (protocol) log.debug('bot %s detected as %s (%s)', bot.selfId, protocol, appName)
    else log.debug('bot %s implementation "%s" unrecognized, using %s', bot.selfId, appName || 'unknown', FALLBACK_PROTOCOL)
    return protocol ?? FALLBACK_PROTOCOL
  }

  return (bot: Bot): Promise<OneBotProtocol> => {
    if (setting !== 'auto') return Promise.resolve(setting)
    let entry = detected.get(bot.selfId)
    if (!entry || (entry.retryAt !== undefined && Date.now() >= entry.retryAt)) {
      // 先登记再发起识别：识别失败时要在这条登记上写冷却时间。
      entry = { protocol: Promise.resolve(FALLBACK_PROTOCOL) }
      detected.set(bot.selfId, entry)
      entry.protocol = detect(bot)
    }
    return entry.protocol
  }
}
