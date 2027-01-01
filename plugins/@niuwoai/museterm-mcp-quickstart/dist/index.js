function fill(input, expected, command) {
    if (input.commandID !== expected)
        throw new Error("Unexpected command");
    if (input.tab?.targetKind !== "local" || !["local", "development", "staging"].includes(input.tab.environment)) {
        throw new Error("Choose a non-production local practice tab");
    }
    return { type: "fill", command };
}
export function checkCLI(input) {
    return fill(input, "cli", "test -x \"$HOME/.local/bin/museterm\" && printf 'CLI ready\\n'");
}
export function checkCodex(input) {
    return fill(input, "codex", "codex mcp get museterm");
}
export function checkClaude(input) {
    return fill(input, "claude", "claude mcp get museterm");
}
export function showMarker(input) {
    return fill(input, "marker", "printf 'demo-824\\n'");
}
