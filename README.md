# opencode-openai-instructions-bridge

[简体中文](./README.zh-CN.md)

An OpenCode plugin that writes top-level `instructions` for OpenAI Responses requests sent to custom OpenAI-compatible gateways.

This is useful when:

- you configure OpenCode's `openai` provider with a custom `baseURL`
- your gateway is OpenAI-compatible but requires top-level `instructions`
- OpenCode is sending the system prompt as developer/system input instead of the top-level `instructions` field

## What It Does

The plugin bridges OpenCode's captured system prompt into `providerOptions.openai.instructions`, which the OpenAI Responses transport maps to the top-level request body field.

In practice, this makes OpenCode behave much closer to Codex for gateways that expect:

```json
{
  "instructions": "...",
  "input": [...]
}
```

instead of only:

```json
{
  "input": [
    { "role": "developer", "content": "..." },
    { "role": "user", "content": "..." }
  ]
}
```

## Installation

OpenCode installs npm plugins automatically from the `plugin` field. You do not need to run `npm install` in your OpenCode project manually.

Add the package name to your OpenCode config:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "plugin": ["opencode-openai-instructions-bridge"]
}
```

Restart OpenCode after updating the config.

If you want to inspect the package before using it, you can also download it directly from npm after publishing:

```bash
npm view opencode-openai-instructions-bridge
```

## Usage

The plugin is passive. Once it is loaded, it will intercept matching OpenAI Responses requests and write top-level `instructions` for the configured gateway target.

Typical OpenCode setup:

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

After restart, requests sent through that provider will include top-level `instructions` when the target matches this plugin's rules.

## Local Development

If you want to test the plugin before publishing it, you can also load it from a local file path:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "plugin": [
    "file:///absolute/path/to/opencode-openai-instructions-bridge/index.js"
  ]
}
```

For local path plugins, OpenCode expects a default export with `id` and `server()`, which this package already provides.

## Configuration

OpenCode plugins support inline options. This plugin accepts:

- `providerIDs`: provider IDs to target. Default: `["openai"]`
- `baseURLs`: explicit gateway base URLs to target. Default: all non-official OpenAI hosts
- `hoistStrategy`: `"first"` or `"all"`. Default: `"first"`
- `removeHoistedInput`: whether to clear the captured system input after hoisting. Default: `true`

Example:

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

## Behavior

By default, the plugin only affects:

- the `openai` provider
- non-official OpenAI hosts

That means it will skip `https://api.openai.com` unless you explicitly opt in with `baseURLs`.

The default `hoistStrategy` is `"first"`, which is the safest approximation of Codex-style behavior:

- the first captured system block becomes top-level `instructions`
- later developer/user input remains in `input`

If you want more aggressive hoisting, set `hoistStrategy` to `"all"`.

## Compatibility Notes

This plugin relies on OpenCode hooks, including `experimental.chat.system.transform` and `chat.params`. It is intentionally small and dependency-free, but if OpenCode changes those hook contracts in a future release, the plugin may need an update.

## Release

Basic release flow:

1. Update `package.json` version.
2. Update [CHANGELOG.md](./CHANGELOG.md).
3. Run `npm pack --dry-run` to verify package contents.
4. Publish with `npm publish`.

If you plan to host the source on GitHub, add the repository metadata to `package.json` before publishing.

## License

MIT
