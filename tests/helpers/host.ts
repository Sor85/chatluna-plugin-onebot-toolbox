import { Context } from 'cordis'
import { Satori } from '@satorijs/core'
import * as toolbox from '../../src'

type Responder = (params: Record<string, unknown>) => unknown

/** 假的 OneBot 机器人：记录每个 action 的参数，按 action 返回预设的 OneBot 响应包。 */
export function createBot(selfId = '10000', responders: Record<string, Responder> = {}) {
  const requests: Array<[string, Record<string, unknown>]> = []
  const bot = {
    platform: 'onebot',
    selfId,
    requests,
    internal: {
      async _request(action: string, params: Record<string, unknown>) {
        requests.push([action, params])
        const responder = responders[action]
        const data = responder ? await responder(params) : null
        return data instanceof Envelope ? data.value : { status: 'ok', retcode: 0, data }
      },
    },
  }
  return bot
}

type FakeBot = ReturnType<typeof createBot>

/** responder 返回它时，原样作为整个响应包返回，用来模拟 OneBot 的业务失败。 */
class Envelope {
  constructor(readonly value: unknown) {}
}

export const failure = (wording: string, retcode = 100) => new Envelope({ status: 'failed', retcode, wording, data: null })

/** 装上真实的 Satori 与工具服务，再加载工具箱插件；协议默认手动指定 NapCat，免得请求记录里多出版本识别。 */
export async function createHost(config: Partial<toolbox.Config> = {}, bots: FakeBot[] = [createBot()]) {
  config = { oneBotProtocol: 'napcat', ...config }
  const ctx = new Context()
  await ctx.plugin(Satori)
  await ctx.plugin((await import('@chatluna/tool')).default, {})
  for (const bot of bots) ctx.satori.bots.push(bot as never)
  await ctx.plugin(toolbox, toolbox.Config(config))
  return { ctx, bot: bots[0]! }
}

export const groupLocation = { platform: 'onebot', selfId: '10000', isDirect: false, guild: '20000', channel: '20000' }
