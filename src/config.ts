import { Schema } from '@chatluna/schema'

export type OneBotProtocol = 'napcat' | 'llbot' | 'snowluma'

/** 配置项取值：`auto` 按每个机器人 `get_version_info` 的 `app_name` 识别，其余为手动指定。 */
export type OneBotProtocolSetting = OneBotProtocol | 'auto'

export type NativeToolKey =
  | 'setSelfProfile'
  | 'setQQAvatar'
  | 'setGroupCard'
  | 'searchGroupMember'
  | 'leaveGroup'
  | 'handleRequest'
  | 'setGroupKick'
  | 'setGroupSpecialTitle'

export interface NativeToolInfo {
  toolName: string
  description: string
}

export interface Config {
  oneBotProtocol: OneBotProtocolSetting
  tools: boolean
  requestNotice: boolean
  debugLogging: boolean
}

/** 原生工具的名称与描述固定，全部注册；启用范围交给 v2 的工具管理。 */
export const NATIVE_TOOLS: Record<NativeToolKey, NativeToolInfo> = {
  setSelfProfile: {
    toolName: 'set_self_profile',
    description: '修改自己的 QQ 资料，可设置昵称、签名和性别。',
  },
  setQQAvatar: {
    toolName: 'set_qq_avatar',
    description: '修改自己的 QQ 头像。imageUrl 填会话里图片的 ref（`<img ref="i…"/>` 的 ref 属性）、HTTP/HTTPS 链接或 OneBot 端可读的本地路径；会话图片与 HTTP/HTTPS 图片会先由插件读取并转为 OneBot base64 文件，避免临时 URL 过期或 OneBot 端无法访问。',
  },
  setGroupCard: {
    toolName: 'set_group_card',
    description: '修改群成员的群昵称。需要自己是群管理员或群主才能使用。',
  },
  searchGroupMember: {
    toolName: 'search_group_member',
    description: '根据 qqid 精确查询群成员的群昵称与 QQ 昵称，或根据群昵称/QQ 昵称搜索 qqid。默认查询当前群聊，可通过 groupId 查询指定群。',
  },
  leaveGroup: {
    toolName: 'set_group_leave',
    description: '退出当前群聊。',
  },
  handleRequest: {
    toolName: 'handle_request',
    description: '根据 OneBot 申请 flag 同意或拒绝好友申请、加群申请或群邀请。',
  },
  setGroupKick: {
    toolName: 'set_group_kick',
    description: '将指定成员踢出群聊。需要自己是群管理员或群主才能使用。',
  },
  setGroupSpecialTitle: {
    toolName: 'set_group_special_title',
    description: '修改或清除群成员的 QQ 群专属头衔。',
  },
}

export const NATIVE_TOOL_KEYS = Object.keys(NATIVE_TOOLS) as NativeToolKey[]

const basicFields = {
  oneBotProtocol: Schema.union([
    Schema.const('auto').description('自动'),
    Schema.const('napcat').description('NapCat'),
    Schema.const('llbot').description('LLBot'),
    Schema.const('snowluma').description('SnowLuma'),
  ]).default('auto').extra('label', 'OneBot 协议')
    .description('按所选实现调整请求参数：LLBot 不支持设置性别；SnowLuma 同意好友申请后另行设置备注；自动按各机器人的版本信息识别，识别失败时按 NapCat 处理'),
}

/** 只提供整体开关；单个工具的启用、停用与权限交给 v2 的「工具」页面。 */
const toolFields = {
  tools: Schema.boolean().default(true).extra('label', '注册工具')
    .description(`向 ChatLuna 注册 ${NATIVE_TOOL_KEYS.length} 个 OneBot 工具：${NATIVE_TOOL_KEYS.map((key) => `\`${NATIVE_TOOLS[key].toolName}\``).join('、')}。单个工具的启用、停用与权限在 WebUI 的「工具」页面管理`),
  requestNotice: Schema.boolean().default(true).extra('label', '申请通知')
    .description('收到好友申请、加群申请或群邀请时唤醒对应会话，把申请 flag 告诉模型，供`handle_request`工具处理。好友申请与群邀请发往申请人的私聊，加群申请发往所申请的群；该工具在工具管理中禁用时不唤醒'),
}

const debugFields = {
  debugLogging: Schema.boolean().default(false).extra('label', '输出调试日志')
    .description('以 info 级别输出工具调用与申请通知的调试信息'),
}

/**
 * 插件配置，直接在 v2 的插件设置页编辑。顶层是分组的 intersect，SchemaForm 把每组的 description 渲染成小节标题；
 * 基础设置与工具分组不折叠，低频的调试分组整组 `.collapse()`。
 * 每个字段都写 `extra('label')`，缺 label 时 SchemaForm 会把配置键当标题显示。
 */
export const Config: Schema<Config> = Schema.intersect([
  Schema.object(basicFields).description('基础设置'),
  Schema.object(toolFields).description('工具'),
  Schema.object(debugFields).description('调试').collapse(),
])
