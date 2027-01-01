const { test } = require("node:test")
const assert = require("node:assert/strict")
const fs = require("node:fs")
const path = require("node:path")
const { execFileSync } = require("node:child_process")

test("ordered overlays, split accessors and offline override removal", t => {
 const root = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "kireji-"))
 t.after(() => fs.rmSync(root, { recursive: true, force: true }))
 function write(file, text) {
  const target = path.join(root, file)
  fs.mkdirSync(path.dirname(target), { recursive: true })
  fs.writeFileSync(target, text)
 }
 write("project/kireji.json", JSON.stringify({
  version: "1.0", defaultHostname: "example.com", publicHostnames: ["example.com"],
  modules: ["../first", "../second"]
 }))
 write("first/src/app/title", "first")
 write("first/src/app/count_get.js", "return this.current")
 write("first/src/app/count_set.js", "this.current = value")
 write("second/src/app/title", "second")
 write("second/src/app/count_get.js", "return this.current * 2")
 write("project/src/app/title", "project")
 const build = (cli, folder, ...args) => {
  execFileSync(process.execPath, [cli, "build", "--output-folder", folder, ...args],
   { cwd: path.join(root, "project"), stdio: "pipe" })
  return path.join(root, "project", folder, "1.0.js")
 }
 const cli = path.join(__dirname, "kireji.js")
 const packed = build(cli, "one")
 const { app } = require(packed)
 assert.equal(app.title, "project")
 app.count = 3
 assert.equal(app.count, 6)
 assert.throws(() => build(cli, "duplicate", "--modules", "../first,../first"), error => error.stdout.includes("Duplicate module"))
 assert.throws(() => build(cli, "missing", "--modules", "../missing"), error => error.stdout.includes("Missing module"))
 fs.renameSync(path.join(root, "first"), path.join(root, "away"))
 fs.renameSync(path.join(root, "second"), path.join(root, "away2"))
 fs.unlinkSync(path.join(root, "project/src/app/title"))
 assert.equal(require(build(packed, "two")).app.title, "second")
 assert.equal(require(build(packed, "three", "--modules", "../first")).app.title, "first")
})
