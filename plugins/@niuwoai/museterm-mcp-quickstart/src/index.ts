interface CommandInput {
  commandID: string
  tab?: { targetKind: string, environment: string }
}

function fill(input: CommandInput, expected: string, command: string) {
  if (input.commandID !== expected) throw new Error("Unexpected command")
  if (input.tab?.targetKind !== "local" || !["local", "development", "staging"].includes(input.tab.environment)) {
    throw new Error("Choose a non-production local practice tab")
  }
  return { type: "fill" as const, command }
}

export function checkCLI(input: CommandInput) {
  return fill(input, "cli", "test -x \"$HOME/.local/bin/museterm\" && printf 'CLI ready\\n'")
}

export function checkCodex(input: CommandInput) {
  return fill(input, "codex", "codex mcp get museterm")
}

export function checkClaude(input: CommandInput) {
  return fill(input, "claude", "claude mcp get museterm")
}

export function showMarker(input: CommandInput) {
  return fill(input, "marker", "printf 'demo-824\\n'")
}
