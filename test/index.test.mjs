import assert from "node:assert/strict"
import { readFileSync, readdirSync, statSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import test from "node:test"

import { checkPluginPackage } from "@niuwoai/museterm-plugin"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const appVersion = "1.274.0-rc6"
const lifecycleScripts = ["preinstall", "install", "postinstall", "prepare"]
const remoteDependency = /^(?:file:|link:|git\+|git:|github:|gitlab:|bitbucket:)/

function pluginDirectories(directory) {
  const found = []
  for (const entry of readdirSync(directory)) {
    const path = join(directory, entry)
    if (!statSync(path).isDirectory() || entry.startsWith(".")) continue
    try {
      statSync(join(path, "package.json"))
      found.push(path)
    } catch {
      found.push(...pluginDirectories(path))
    }
  }
  return found
}

test("index.json names a directory and the same version", () => {
  const index = JSON.parse(readFileSync(join(root, "index.json"), "utf8"))
  assert.ok(Array.isArray(index))
  assert.ok(index.length >= 3)
  const seen = new Set()
  for (const entry of index) {
    assert.equal(typeof entry.name, "string")
    assert.equal(typeof entry.version, "string")
    assert.equal(typeof entry.description, "string")
    assert.match(entry.repository, /^niuwoai\/[a-z0-9-]+$/)
    assert.equal(seen.has(entry.name), false)
    seen.add(entry.name)
    const packageDir = join(root, "plugins", ...entry.name.split("/"))
    const packageValue = JSON.parse(readFileSync(join(packageDir, "package.json"), "utf8"))
    assert.equal(packageValue.name, entry.name)
    assert.equal(packageValue.version, entry.version)
    assert.equal(packageValue.repository.url, `git+https://github.com/${entry.repository}.git`)
    statSync(join(packageDir, "dist", "index.js"))
  }
})

test("every plugin package covers 1.274.0-rc6 and has no lifecycle script", () => {
  const directories = pluginDirectories(join(root, "plugins"))
  assert.equal(directories.length >= 3, true)
  for (const directory of directories) {
    const packageValue = JSON.parse(readFileSync(join(directory, "package.json"), "utf8"))
    const issues = checkPluginPackage(packageValue, { appVersion })
    assert.deepEqual(issues, [], `${packageValue.name}: ${JSON.stringify(issues)}`)
    const scripts = packageValue.scripts ?? {}
    for (const name of lifecycleScripts) {
      assert.equal(scripts[name], undefined)
    }
    for (const field of ["dependencies", "optionalDependencies"]) {
      const specs = packageValue[field] ?? {}
      for (const spec of Object.values(specs)) {
        assert.equal(remoteDependency.test(String(spec)), false)
      }
    }
    assert.equal(packageValue.museterm.entry, "dist/index.js")
    statSync(join(directory, "src", "index.ts"))
  }
})

const quickstart = join(root, "plugins/@niuwoai/museterm-mcp-quickstart")
const { museterm } = JSON.parse(readFileSync(join(quickstart, "package.json"), "utf8"))
const entry = await import("../plugins/@niuwoai/museterm-mcp-quickstart/dist/index.js")
const expected = {
  cli: "test -x \"$HOME/.local/bin/museterm\" && printf 'CLI ready\\n'",
  codex: "codex mcp get museterm",
  claude: "claude mcp get museterm",
  marker: "printf 'demo-824\\n'",
}
const local = { targetKind: "local", environment: "local" }

test("quickstart requests only command palette and fill permissions", () => {
  assert.deepEqual(museterm.permissions, ["palette", "terminal.fill"])
  assert.deepEqual(museterm.commands.map(c => c.id), Object.keys(expected))
})

for (const command of museterm.commands) {
  const handler = entry[command.export]
  const commandID = command.id
  test(commandID + " fills one literal line matching both previews", () => {
    const result = handler({commandID, tab:local})
    assert.deepEqual(result, {type:"fill", command:expected[commandID]})
    assert.doesNotMatch(result.command, /[\r\n\0]/)
    for (const locale of ["en","zh-Hans"]) assert.equal(command.subtitle[locale], result.command)
  })
  test(commandID + " rejects mismatched commands and ineligible tabs", () => {
    assert.throws(() => handler({commandID:"other", tab:local}), /Unexpected command/)
    for (const tab of [undefined, {}, {...local, targetKind:"ssh"}, {...local, environment:"production"},
      {...local, environment:"unknown"}, {targetKind:"local"}]) {
      assert.throws(() => handler({commandID, tab}), /practice tab/)
    }
  })
}
