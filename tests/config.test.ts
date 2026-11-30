import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { Schema } from '@chatluna/schema'
import { Config, NATIVE_TOOLS, inject } from '../src'

const fieldsOf = (schema: Schema | undefined): Record<string, Schema> =>
  schema?.type === 'intersect' ? Object.assign({}, ...(schema.list ?? []).map(fieldsOf)) : { ...schema?.dict }

/** 递归列出所有字段，对象分组本身不算字段。 */
function leaves(schema: Schema, path = ''): Array<[string, Schema]> {
  return Object.entries(fieldsOf(schema)).flatMap(([key, field]) => {
    const next = path ? `${path}.${key}` : key
    return field.type === 'object' ? leaves(field, next) : [[next, field] as [string, Schema]]
  })
}

describe('插件配置', () => {
  it('包元数据的服务声明与入口 inject 一致，过滤、唤醒与读取会话图片用的服务只作为可选服务出现', () => {
    const manifest = JSON.parse(readFileSync(resolve('package.json'), 'utf8'))
    expect(manifest.cordis.service.required).toEqual(inject)
    expect(manifest.cordis.service.optional).toEqual(['agents', 'chat', 'chatluna_storage'])
    expect(manifest.license).toBe('MIT')
  })

  it('配置直接在 v2 插件页编辑：字段都可见，按分组出小节标题，低频分组整组折叠，不提供编辑工具的配置', () => {
    expect(Config.type).toBe('intersect')
    const sections = Config.list ?? []
    expect(sections.map((section) => section.meta.description)).toEqual(['基础设置', '工具', '调试'])
    expect(sections.map((section) => section.meta.collapse)).toEqual([undefined, undefined, true])
    expect(leaves(Config).some(([, field]) => field.meta.hidden)).toBe(false)
    // 只有整体开关 tools，没有单个工具的开关或改名配置。
    expect(leaves(Config).map(([key]) => key).filter((key) => /tool/i.test(key))).toEqual(['tools'])
  })

  it('默认使用 NapCat 并打开申请通知，不再提供变量配置', () => {
    const config = Config({})
    expect(config.oneBotProtocol).toBe('napcat')
    expect(leaves(Config).map(([key]) => key)).toEqual(['oneBotProtocol', 'tools', 'requestNotice', 'debugLogging'])
    expect(config.requestNotice).toBe(true)
    expect(config.debugLogging).toBe(false)
  })

  it('注册工具是默认打开的开关，说明列出全部工具并指向「工具」页面', () => {
    const field = fieldsOf(Config.list?.[1]).tools!
    const notice = String(field.meta.description)
    expect(field.type).toBe('boolean')
    for (const { toolName } of Object.values(NATIVE_TOOLS)) expect(notice).toContain(`\`${toolName}\``)
    expect(notice).toContain('「工具」页面')
    expect(Config({}).tools).toBe(true)
  })

  it('每个字段都有标题，说明符合配置文案规范', () => {
    const fields = leaves(Config)
    for (const [key, field] of fields) {
      expect((field.meta as { label?: string }).label, key).toMatch(/\S/)
      const text = field.meta.description
      if (typeof text !== 'string') continue
      expect(text, key).not.toMatch(/[。.]$/)
      expect(text, key).not.toMatch(/ `|` /)
    }
  })
})
