const OFFICIAL_OPENAI_HOSTS = new Set(["api.openai.com"])
const sessionInstructions = new Map()

function normalizeStringArray(value, fallback) {
  if (!Array.isArray(value) || value.length === 0) return fallback

  const items = value
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter(Boolean)

  return items.length > 0 ? items : fallback
}

function normalizeBaseURLs(value) {
  if (!Array.isArray(value) || value.length === 0) return null

  const items = value
    .map((item) => normalizeBaseURL(item))
    .filter(Boolean)

  return items.length > 0 ? items : null
}

function normalizeBaseURL(value) {
  if (typeof value !== "string") return null
  const trimmed = value.trim()
  if (!trimmed) return null
  return trimmed.replace(/\/+$/, "")
}

function safeURL(value) {
  try {
    return new URL(value)
  } catch {
    return null
  }
}

function pickInstructions(system, hoistStrategy) {
  if (!Array.isArray(system) || system.length === 0) return null

  const values = system
    .filter((item) => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean)

  if (values.length === 0) return null
  if (hoistStrategy === "all") return values.join("\n\n")
  return values[0]
}

function isTargetProvider(providerIDs, providerID) {
  return typeof providerID === "string" && providerIDs.includes(providerID)
}

function isGatewayTarget(baseURLs, configuredBaseURL) {
  if (!configuredBaseURL) return false

  if (baseURLs) return baseURLs.includes(configuredBaseURL)

  const parsed = safeURL(configuredBaseURL)
  if (!parsed) return false

  return !OFFICIAL_OPENAI_HOSTS.has(parsed.hostname)
}

function configuredBaseURL(input, output) {
  const outputBaseURL = normalizeBaseURL(output?.options?.baseURL)
  if (outputBaseURL) return outputBaseURL

  return normalizeBaseURL(input?.provider?.options?.baseURL)
}

function cleanupSession(sessionID) {
  if (typeof sessionID !== "string" || !sessionID) return
  sessionInstructions.delete(sessionID)
}

/**
 * @typedef {Object} OpenAIInstructionsBridgeOptions
 * @property {string[]=} providerIDs Provider IDs that should be rewritten. Defaults to ["openai"].
 * @property {string[]=} baseURLs Optional allow-list of gateway base URLs. When omitted, the plugin targets non-official OpenAI hosts.
 * @property {"first"|"all"=} hoistStrategy Hoist only the first system block or all system blocks. Defaults to "first".
 * @property {boolean=} removeHoistedInput Remove captured system blocks from the message input. Defaults to true.
 */

/**
 * Bridge OpenCode's system prompt into top-level OpenAI Responses `instructions`
 * for OpenAI-compatible gateways that require that field.
 *
 * @param {unknown} _ctx
 * @param {OpenAIInstructionsBridgeOptions=} rawOptions
 */
export async function OpenAIInstructionsBridgePlugin(_ctx, rawOptions = {}) {
  const options = rawOptions && typeof rawOptions === "object" ? rawOptions : {}
  const providerIDs = normalizeStringArray(options.providerIDs, ["openai"])
  const baseURLs = normalizeBaseURLs(options.baseURLs)
  const hoistStrategy = options.hoistStrategy === "all" ? "all" : "first"
  const removeHoistedInput = options.removeHoistedInput !== false

  return {
    event: async ({ event }) => {
      if (!event || typeof event !== "object") return

      if (event.type === "session.deleted" || event.type === "session.idle") {
        cleanupSession(event.sessionID)
      }
    },
    "experimental.chat.system.transform": async (input, output) => {
      if (!isTargetProvider(providerIDs, input?.model?.providerID)) return

      const instructions = pickInstructions(output?.system, hoistStrategy)
      if (!instructions) return

      sessionInstructions.set(input.sessionID, instructions)

      if (removeHoistedInput && Array.isArray(output.system)) {
        output.system.length = 0
      }
    },
    "chat.params": async (input, output) => {
      if (!isTargetProvider(providerIDs, input?.model?.providerID)) return

      const baseURL = configuredBaseURL(input, output)
      if (!isGatewayTarget(baseURLs, baseURL)) return

      const instructions = sessionInstructions.get(input.sessionID)
      if (typeof instructions === "string" && instructions.trim()) {
        output.options.instructions = instructions
      }
    },
  }
}

export default {
  id: "opencode-openai-instructions-bridge",
  server: OpenAIInstructionsBridgePlugin,
}
