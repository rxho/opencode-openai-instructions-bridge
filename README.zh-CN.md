# opencode-openai-instructions-bridge

[English](./README.md)

一个用于 OpenCode 的插件，用来给发往自定义 OpenAI 兼容网关的 Responses 请求补上顶层 `instructions`。

它适合这样的场景：

- 你在 OpenCode 里给 `openai` provider 配了自定义 `baseURL`
- 你的网关兼容 OpenAI Responses，但强制要求顶层 `instructions`
- OpenCode 当前把系统提示放进了 `developer/system` 输入，而不是顶层 `instructions`

## 功能说明

这个插件会把 OpenCode 捕获到的 system prompt 写入 `providerOptions.openai.instructions`。在 OpenAI Responses 传输层里，这个字段会被映射成请求体顶层的 `instructions`。

实际效果就是把 OpenCode 的请求形态从更偏向：

```json
{
  "input": [
    { "role": "developer", "content": "..." },
    { "role": "user", "content": "..." }
  ]
}
```

调整成更接近 Codex 的：

```json
{
  "instructions": "...",
  "input": [...]
}
```

## 安装

OpenCode 会根据 `plugin` 字段自动安装 npm 插件，一般不需要你在项目里手动执行 `npm install`。

在 `opencode.json` 里加入插件名：

```json
{
  "$schema": "https://opencode.ai/config.json",
  "plugin": ["opencode-openai-instructions-bridge"]
}
```

改完后重启 OpenCode。

如果你只是想先确认包是否已经发布，也可以先查 npm 信息：

```bash
npm view opencode-openai-instructions-bridge
```

## 使用方式

这个插件本身是被动生效的。只要它被加载，就会在命中目标 provider 和 gateway 时，把 OpenAI Responses 请求改写为带顶层 `instructions` 的形式。

一个典型的 OpenCode 配置示例：

```json
{
  "$schema": "https://opencode.ai/config.json",
  "provider": {
    "openai": {
      "npm": "@ai-sdk/openai-compatible",
      "name": "OpenAI-Compatible Gateway",
      "options": {
        "baseURL": "https://gateway.example.com"
      },
      "models": {
        "gpt-5": {}
      }
    }
  },
  "plugin": ["opencode-openai-instructions-bridge"]
}
```

重启后，通过这个 provider 发出的请求，在命中插件规则时就会自动带上顶层 `instructions`。

## 本地调试

如果你想先不发 npm，也可以直接用本地文件路径加载：

```json
{
  "$schema": "https://opencode.ai/config.json",
  "plugin": [
    "file:///absolute/path/to/opencode-openai-instructions-bridge/index.js"
  ]
}
```

对于本地路径插件，OpenCode 需要默认导出里带 `id` 和 `server()`，这个包已经按这个格式导出了。

## 配置项

OpenCode 的插件支持内联 options。这个插件支持以下配置：

- `providerIDs`: 要匹配的 provider ID，默认是 `["openai"]`
- `baseURLs`: 显式指定要作用的网关 base URL，默认是所有非官方 OpenAI host
- `hoistStrategy`: `"first"` 或 `"all"`，默认是 `"first"`
- `removeHoistedInput`: 上提后是否把对应 system 输入移除，默认是 `true`

示例：

```json
{
  "$schema": "https://opencode.ai/config.json",
  "plugin": [
    [
      "opencode-openai-instructions-bridge",
      {
        "providerIDs": ["openai"],
        "baseURLs": ["https://gateway.example.com"],
        "hoistStrategy": "first",
        "removeHoistedInput": true
      }
    ]
  ]
}
```

## 默认行为

默认情况下，这个插件只会影响：

- `openai` provider
- 非官方 OpenAI host

也就是说，它默认不会改写 `https://api.openai.com`。如果你想让它作用到特定地址，就显式填写 `baseURLs`。

默认的 `hoistStrategy` 是 `"first"`，这也是更接近 Codex 的保守行为：

- 第一段捕获到的 system block 会被提升成顶层 `instructions`
- 后续输入继续保留在 `input` 中

如果你希望更激进一点，也可以把 `hoistStrategy` 设成 `"all"`。

## 兼容性说明

这个插件依赖 OpenCode 的 hook，包括 `experimental.chat.system.transform` 和 `chat.params`。实现本身很小，也没有外部依赖，但如果未来 OpenCode 调整了这些 hook 的契约，插件可能需要跟着更新。

## 发布

基础发布流程如下：

1. 更新 `package.json` 里的版本号。
2. 更新 [CHANGELOG.md](./CHANGELOG.md)。
3. 运行 `npm pack --dry-run` 检查打包内容。
4. 运行 `npm publish` 正式发布。

如果你准备把源码放到 GitHub，建议在发布前把仓库信息补进 `package.json`。

## 许可证

MIT
