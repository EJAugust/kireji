// Temporary bridge between the last paired runtime and the 0.195 sources.
// Build in isolation. Never check out files over the developer's working tree.
const fs = require("node:fs")
const path = require("node:path")
const { execFileSync } = require("node:child_process")
const { join } = path
const project = process.cwd()
const read = file => fs.readFileSync(file, "utf8")
const json = file => JSON.parse(read(file))
const write = (file, value) => fs.writeFileSync(file, JSON.stringify(value, null, 1))
const config = json(join(project, "kireji.json"))
const version = config.version
if (!/^\d+\.\d+$/.test(version)) throw Error("Expected a numeric major.patch version")
const temp = fs.mkdtempSync(join(require("node:os").tmpdir(), "kireji-recovery-"))
const framework = join(temp, "kireji")
const demo = join(temp, "demo")

function extract(repo, revision, folder) {
 const archive = execFileSync("git", ["-C", repo, "archive", "--format=tar", revision], { maxBuffer: 64 << 20 })
 fs.mkdirSync(folder)
 execFileSync("tar", ["-xf", "-", "-C", folder], { input: archive })
}

function overlay() {
 const settings = join(demo, "kireji.json")
 write(settings, { ...json(settings), version, publicHosts: config.publicHostnames, defaultHost: config.defaultHostname })
 const road = "src/com/ejaugust/river-road"
 const current = join(project, road)
 const target = join(demo, road)
 const home = "levels/home"
 const scene = json(join(current, home, "level.gltf"))
 for (const { uri } of [...scene.images, ...scene.buffers, { uri: "level.gltf" }]) {
  if (!/^[\w.-]+\.(png|bin|gltf)$/.test(uri)) throw Error("Invalid scene resource " + uri)
  fs.copyFileSync(join(current, home, uri), join(target, home, uri))
 }
 const landing = join(demo, "src/landing-model.json")
 const model = json(landing)
 const pose = json(join(project, "src/landing-model.json")).com.ejaugust["river-road"]
 model.com.ejaugust["river-road"] = { camera: pose.camera, levels: pose.levels }
 write(landing, model)
 const camera = join(target, "camera/part.json")


 const game = join(framework, "src/parts/abstract/gltf-game")
 const newer = join(__dirname, "src/parts/abstract/a-gltf-game")
 write(camera, { ...json(camera), ...json(join(newer, "camera/settings.json")), ...json(join(current, "camera/settings.json")) })
 const manifest = join(game, "part.json")
 write(manifest, { ...json(manifest), ...json(join(newer, "settings.json")) })
 fs.writeFileSync(join(game, "camera/buffer_get.js"), read(join(newer, "camera/buffer_get.js"))
  .replace('parent: {', '[".."]: {').replace('"settings.json": {', 'manifest: {')
  .replaceAll('thisGLTFGameCamera["settings.json"]', 'thisGLTFGameCamera.manifest'))
 fs.writeFileSync(join(game, "camera/build.js"), 'define(thisGLTFGameCamera, { currentFOV: { writable: true }, currentHeight: { writable: true } })')
 fs.writeFileSync(join(game, "reactToKeyboardInput.js"), read(join(newer, "reactToKeyboardInput.js"))
  .replaceAll('thisGLTFGame["settings.json"]', 'thisGLTFGame.manifest'))
 fs.copyFileSync(join(newer, "unlit.wgsl"), join(game, "unlit.wgsl"))
 fs.writeFileSync(join(game, "async-load-level.js"), read(join(newer, "async-load-level.js"))
  .replaceAll('camera["settings.json"]', 'camera.manifest'))
 fs.copyFileSync(join(newer, "levels/a-level/data_resolve.js"), join(game, "levels/level/data_static.js"))

 // Translate the separate input declarations into 0.22 action manifests.
 const music = join(current, "soundtrack")
 const soundtrack = join(target, "soundtrack")
 const actions = {}
 fs.cpSync(music, soundtrack, { recursive: true, filter(file) {
  if (file.endsWith(".in.js")) {
   actions[path.basename(file, ".in.js")] = read(file).trim().split(/,\s*/)
   return false
  }
  return !["base", "order.json", "name"].includes(path.basename(file))
 } })
 write(join(soundtrack, "part.json"), { name: read(join(music, "name")).trim(), prototype: "mix.~", order: json(join(music, "order.json")), actions })
 fs.writeFileSync(join(soundtrack, "build.js"), read(join(music, "build.js")).replace("lazy()", "resolve()"))
 for (const factor of ["measure", "sixth"]) {
  for (const file of fs.readdirSync(join(soundtrack, factor))) {
   const source = join(soundtrack, factor, file)
   fs.writeFileSync(source, read(source).replaceAll("thisDomain", "thisPart"))
  }
 }
 for (const action of ["async-play.js", "async-pause.js"])
  fs.copyFileSync(join(current, action), join(target, action))

 require("./recovery/studio.cjs")(framework, join(project, config.modules[0], "src/app/kireji"))
 require("./recovery/theme.cjs")(framework, demo)
}

try {
 extract(__dirname, "337b403379c96fea9a57880b7a0393ed1b4b6e1c", framework)
 extract(project, "9a7a5f56754f5f277e17f2dd117c725c54b4c9b2", demo)
 overlay()
 // Keep the recovery server local and separate from the normal dev origin.
 const server = join(framework, "src/parts/core/server/sync-install.js")
 fs.writeFileSync(server, read(server).replace("httpServer.listen(config.port, ", 'httpServer.listen(config.port, "127.0.0.1", '))
 const gitDir = execFileSync("git", ["rev-parse", "--absolute-git-dir"], { encoding: "utf8" }).trim()
 execFileSync(process.execPath, [join(framework, "kireji.js"), "build"], {
  cwd: demo, env: { ...process.env, GIT_DIR: gitDir }, stdio: "inherit"
 })
 const artifact = join(demo, "build", version + ".js")
 const app = require(artifact)
 const studio = "kireji.app"
 const scope = "/" + version.split(".")[0] + "/"
 const landing = app.proxy(studio, scope).head.Location
 const state = app.decode(landing.split("/")[2])
 const road = state.com.ejaugust["river-road"]
 const pose = json(join(project, "src/landing-model.json")).com.ejaugust["river-road"]
 const assert = require("node:assert/strict")
 assert.deepEqual(road.camera, pose.camera)
 for (const axis of ["x", "z"]) assert.equal(road.levels.home[axis], pose.levels.home[axis])
 state.app.kireji.editor["tab-group"].openTabs = [{ host: "home.levels.river-road.ejaugust.com", componentName: "river.png", payload: 0 }]
 const image = app.proxy(studio, scope + app.encode(state) + "/")
 assert.match(image.body, /alt="river.png" src="data:image\/png;base64,iVBOR/)
 for (const host of config.publicHostnames) {
  const location = app.proxy(host, scope).head.Location
  const page = app.proxy(host, location)
  if (page.status !== 200 || !page.body.includes("<html")) throw Error("Snapshot failed for " + host)
 }
 const output = join(project, "build", "recovery")
 fs.mkdirSync(output, { recursive: true })
 fs.copyFileSync(artifact, join(output, version + ".js"))
 console.log("Verified " + config.publicHostnames.length + " hosts. Recovered " + join(output, version + ".js"))
} finally {
 fs.rmSync(temp, { recursive: true, force: true })
}
