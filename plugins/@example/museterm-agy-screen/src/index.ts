interface ScreenInput {
  kind: string
  screen: string
  bounds: {
    lines: number
    characters: number
  }
  tab: {
    id: string
    targetKind: "local" | "ssh"
    environment: string
  }
}

interface ScreenResult {
  activity: "blocked" | "unknown"
  blockReason?: "approval" | "question" | "other"
  confidence: "low" | "medium"
}

interface MessageResult {
  type: "message"
  title: string
  body: string
}

/**
 * Recognizes the Antigravity MCP tool approval menu. The host only calls this after its built-in
 * rules returned unknown, so a live selected row and a yes/no pair are both required.
 */
export function classifyScreen(input: ScreenInput): ScreenResult {
  if (input.kind !== "agy") {
    return { activity: "unknown", confidence: "low" }
  }
  const lines = input.screen
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0)

  const header = lines.some((line) => line === "Allow calling this tool?" || line === "允许调用此工具？")
  const selectedApproval = lines.some((line) =>
    /^(?:>|❯|›)\s*1\.\s*(?:yes\b|是)/i.test(line),
  )
  const rejection = lines.some((line) => /^(?:[2-9])\.\s*(?:no\b|否)/i.test(line))

  if (header && selectedApproval && rejection) {
    return { activity: "blocked", blockReason: "approval", confidence: "low" }
  }
  return { activity: "unknown", confidence: "low" }
}

export function status(): MessageResult {
  return {
    type: "message",
    title: "AGY MCP screen detector",
    body: "Recognizes Antigravity MCP tool approval menus. It never writes to the terminal.",
  }
}
