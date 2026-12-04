# chatluna-plugin-onebot-toolbox

ChatLuna v2 插件：为 ChatLuna 提供 OneBot（QQ）原生工具，仅支持 OneBot 平台（NapCat、LLBot、SnowLuma）。

## 功能

### 原生工具

注册给模型调用的工具，只在 OneBot 会话中提供。设置中的「注册工具」默认打开，关闭后不注册任何工具；单个工具的启用、停用与权限在 WebUI 的「工具」页面管理：

| 工具 | 默认名称 | OneBot action |
| --- | --- | --- |
| 修改自身账户信息（昵称、签名、性别） | `set_self_profile` | `set_qq_profile` |
| 修改 QQ 头像 | `set_qq_avatar` | `set_qq_avatar` |
| 修改群成员昵称 | `set_group_card` | `set_group_card` |
| 搜索群成员（按 qqid、群昵称或 QQ 昵称） | `search_group_member` | `get_group_member_list` |
| 退群 | `set_group_leave` | `set_group_leave` |
| 踢出群成员 | `set_group_kick` | `set_group_kick` |
| 修改群成员专属头衔 | `set_group_special_title` | `set_group_special_title` |

- QQ 头像工具接受会话里的图片（聊天中发送的图片可直接设为头像）、HTTP/HTTPS 链接或 OneBot 端可读的本地路径；会话图片与 HTTP/HTTPS 图片先读成 OneBot `base64://` 文件再提交，避免 OneBot 端访问不到临时图片地址。会话图片从 ChatLuna 的文件存储读取，存储中的临时文件过期后需重新发送。
- 设置中的「OneBot 协议」默认自动：按各机器人 `get_version_info` 返回的实现名称识别 NapCat、LLBot、SnowLuma，识别失败时按 NapCat 处理；也可手动指定。
- 工具默认对所有用户开放；如需收紧，在 ChatLuna 的权限页按 `tool:<工具名>` 设置。

### 好友与群申请

0.0.8 起移除申请通知与 `handle_request` 工具，改由 ChatLuna 自带的 `@chatluna/platform-requests` 处理：申请先入库，再唤醒配置的审核会话，由它提供的 `handle_request` 工具同意或拒绝；SnowLuma 同意好友申请后的备注由 `@chatluna/platform-onebot` 补设。升级步骤：

1. 先把本插件升级到 0.0.8 或更高版本。旧版本注册的同名 `handle_request` 会让官方插件跳过注册自己的工具。
2. 在插件设置中启用 `@chatluna/platform-requests`（默认停用），在「审核唤醒目标」中按申请类型填写审核会话的路由键，例如私聊审核填 `satori:onebot:<机器人QQ>:user::<管理员QQ>`，群聊审核填 `satori:onebot:<机器人QQ>:channel:<群号>`。留空的类型不唤醒。
3. 审核会话的路由需要开启回复，否则唤醒失败，通知中心推送告警。

### 群聊信息

旧版本的 `{userInfo}`、`{botInfo}`、`{groupInfo}`、`{groupShutList}` 变量已移除，预设中的引用需要删除。成员与群资料（群昵称、身份、等级、头衔、群主与管理员、成员数、禁言列表等）由 ChatLuna 自带的 `look` 工具与 OneBot 平台插件提供，模型按需调用。

## 安装

在 ChatLuna v2 的插件市场搜索 `onebot-toolbox` 安装，或在项目目录执行：

```sh
yarn add chatluna-plugin-onebot-toolbox
```

启用插件后，在 WebUI「插件设置」页选中本插件编辑配置。

## License

MIT
