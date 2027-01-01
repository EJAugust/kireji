#!/usr/bin/env node
function ƒ() {
 const packed = null
 // End of packed literal.
 const _ = packed?.tree
 const node = typeof module === "object" && typeof require === "function"
 const main = node && require.main === module
 const argv = main ? process.argv.slice(2) : []
 const cli = !_ || main && ["build", "init", "-h", "--help", "-v", "--version"].includes(argv[0])
 const environment = cli ? "node-cli" : node ? main ? "node-main" : "node-module"
  : typeof document === "undefined" ? "offline-server" : "client"
 const kirejiVersion = packed?.kirejiVersion ?? require("./package.json").version
 const config = cli ? {} : packed.config
 const projectName = packed?.projectName
 const ETag = packed?.ETag
 const authorshipData = packed?.authorshipData
 const args = cli ? argv.slice(1) : argv

 if (cli) return runCLI(argv[0])

 function artifactScript() {
  return "#!/usr/bin/env node\n" + ƒ.toString() + "\nƒ()"
 }

 /** A retro-looking message that is logged as soon as the static inner scope comes into existence. */
 const welcomeMessage = `
     ▌ ▘     ▘▘ ${kirejiVersion}
 k = ▙▘▌▛▘█▌ ▌▌ ${projectName}
     ▛▖▌▌ ▙▖ ▌▌ ${ETag}
            ▙▌  ${environment}`

 /** Logs a message to the console with the given verbosity. */
 function log(verbosity, ...data) {
  logAny(verbosity, data, "log")
 }

 /** Logs a console warning with verbosity zero. */
 function warn(...data) {
  logAny(0, data, "warn")
 }

 /** Logs a console debug message with verbosity zero. */
 function debug(...data) {
  logAny(0, data, "debug")
 }

 /** Logs a console error with verbosity zero. */
 function error(...data) {
  logAny(0, data, "error")
 }

 /** The root logging function used by other logging functions. Logs information to the console while also handling callbacks for attached log listeners. */
 function logAny(verbosity, data, method) {
  if (["error", "warn"].includes(method) || (config.debug || environment.startsWith("node-")) && verbosity <= config.verbosity)
   console[method](...(environment === "offline-server" ? ["offline-server:", ...data] : data))

  if (logAny.isCallingBack) {
   if (!logAny.suppressLoopWarning)
    console.warn(`Logging event listener triggered itself. Listener callback ignored.`)
   return
  }

  logAny.callbacks?.forEach(callback => {
   logAny.isCallingBack = true
   logAny.suppressLoopWarning = logAny.suppressionMap.get(callback)
   callback(verbosity, data, method)
   logAny.suppressLoopWarning = undefined
   logAny.isCallingBack = false
  })
 }

 /** Opens a collapsed log group with the given label at the given verbosity, calls the given callback (passing a log function with the same verbosity as an argument), closes the log group, then returns the result of the callback. */
 function logScope(verbosity, label, callback) {
  logAny(verbosity, [label], "groupCollapsed")
  const output = callback?.((...data) => logAny(verbosity, data, "log"))
  logAny(verbosity, [], "groupEnd")
  return output
 }

 /** Attaches to all log events by adding the given callback to the list of callbacks that are called during log events.  */
 function logAttach(callback, suppressLoopWarning) {
  if (typeof callback !== "function")
   throw new TypeError(`Log Attach Error: callback must be of type function (got ${typeof callback}).`)
  logAny.callbacks ??= new Set()
  logAny.callbacks.add(callback)
  logAny.suppressionMap ??= new Map()
  logAny.suppressionMap.set(callback, suppressLoopWarning)
 }

 /** Detaches from all log by removing the given callback from the list of callbacks that are called during log events.  */
 function logDetach(callback) {
  logAny.callbacks?.delete(callback)
  logAny.suppressionMap?.delete(callback)
 }

 /** Logs a table displaying the entropy and cardinality of the runtime state space of the given array of domains. */
 function logEntropy(verbosity, ...domains) {

  if (verbosity > config.verbosity)
   return

  const table = {}
  const maxDomainPath = 44

  for (let i = 0; i < domains.length; i++) {

   /** @type {IPartAny} */
   const domain = domains[i]

   if (!domain.isController)
    continue

   const shortName = domain.path.length > maxDomainPath ? (() => {
    const halfLength = Math.trunc(maxDomainPath / 2)
    const leftHalf = domain.path.slice(0, halfLength - 2)
    const rightHalf = domain.path.slice(-halfLength - 1)
    return leftHalf + "..." + rightHalf
   })() : domain.path
   table[shortName] = {
    "ch": RID.toCharms(domain.cardinality),
    "Cardinality": domain.cardinality >= 1_000_000_000_000_000n ? RID.toScientific(domain.cardinality) : domain.cardinality
   }
  }

  logAny(verbosity, [table], "table")
 }

 /** A special wrap around logScope which logs server events with a reliable server format. */
 function logServerScope(col1, col2, col3, callback) {
  return logScope(0, `\n${("" + col1).padEnd(22, " ")} ${(environment.startsWith("node") ? Math.trunc(process.memoryUsage().rss / 1024 / 1024) + " MiB" : "--").padEnd(8, " ")} ${("" + col2).padStart(24, " ")} ${col3}`, log => callback((col1, col2, col3) => log(`${("" + col1).padEnd(20, " ")} ${(environment.startsWith("node") ? Math.trunc(process.memoryUsage().rss / 1024 / 1024) + " MiB" : "--").padEnd(8, " ")} ${("" + col2).padStart(24, " ")} ${col3}`)))
 }

 // Announce entering the scope.
 log(1, welcomeMessage + "\n")

 function lazy(receiver, key, resolve) {
  const value = resolve()
  Object.defineProperty(receiver, key, { value, enumerable: true, configurable: true })
  return value
 }

 function baseName(hostname, reference = "a-part.~") {
  if (hostname === "a-part.abstract.parts") return null
  if (reference === "~") return "abstract.parts"
  if (reference.endsWith(".~")) return reference.slice(0, -2) + ".abstract.parts"
  const dots = reference.match(/\.*$/)[0].length
  if (dots === 1) return reference.slice(0, -1)
  const labels = hostname ? hostname.split(".") : []
  if (dots > labels.length + 1) throw new Error("Base outside root at " + hostname)
  return [reference.slice(0, reference.length - dots), ...labels.slice(Math.max(0, dots - 1))].filter(Boolean).join(".")
 }

 // Keep the path order identical on both sides of the ownership bitmask.
 function comparePaths(a, b) {
  return a.localeCompare(b, "en", { numeric: true }) || (a < b ? -1 : a > b ? 1 : 0)
 }

 function accessorLabel(kind, key) {
  return /^[a-zA-Z_$][\w$]*$/.test(key) ? kind + key[0].toUpperCase() + key.slice(1) : kind + " " + key
 }

 // Only directory labels can name domains. Never invoke a getter while indexing.
 const partsByHostname = Object.create(null)
 const paths = ["e:"]
 function index(owner, hostname, path) {
  partsByHostname[hostname] = owner
  for (const [label, descriptor] of Object.entries(Object.getOwnPropertyDescriptors(owner))) {
   const childPath = path + "/" + label
   if (label.startsWith("*") && typeof descriptor.value === "function") {
    const key = label.slice(1)
    paths.push(path + "/" + key)
    delete owner[label]
    Object.defineProperty(owner, key, {
     enumerable: true, configurable: true,
     get() { return lazy(this, key, () => descriptor.value.call(this)) }
    })
   } else if ("value" in descriptor) {
    paths.push(childPath)
    const value = descriptor.value
    if (value && typeof value === "object" && !label.includes("."))
     index(value, hostname ? label + "." + hostname : label, childPath)
   } else {
    for (const kind of ["get", "set"])
     if (descriptor[kind]) paths.push(path + "/" + accessorLabel(kind, label))
   }
  }
 }
 index(_, "", "e:")
 const bits = BigInt("0x" + authorshipData).toString(2).padStart(paths.length, "0")
 const ownershipMap = new Map(paths.sort(comparePaths).map((path, i) => [path, bits[i] === "1"]))
 // Resolve inherited child definitions without evaluating accessors.
 const names = new Map(Object.entries(partsByHostname).map(([name, part]) => [part, name]))
 const linked = new Set()
 const linking = new Set()
 function lookup(name) {
  if (Object.hasOwn(partsByHostname, name)) return partsByHostname[name]
  const [label, ...labels] = name.split(".")
  const parent = lookup(labels.join("."))
  if (!parent) return
  link(parent)
  return childOf(parent, label)
 }
 function childOf(parent, label) {
  for (let p = parent; p; p = Object.getPrototypeOf(p)) {
   const descriptor = Object.getOwnPropertyDescriptor(p, label)
   if (descriptor) return names.has(descriptor.value) ? descriptor.value : undefined
  }
 }
 function link(owner) {
  if (linked.has(owner)) return
  const hostname = names.get(owner)
  if (linking.has(owner)) throw new Error("Circular base at " + hostname)
  linking.add(owner)
  const reference = Object.getOwnPropertyDescriptor(owner, "base")?.value
  const base = baseName(hostname, reference)
  let prototype
  if (reference === undefined && hostname && base !== null) {
   const [label, ...labels] = hostname.split(".")
   const parent = partsByHostname[labels.join(".")]
   if (!linking.has(parent)) {
    link(parent)
    prototype = childOf(Object.getPrototypeOf(parent), label)
   }
  }
  if (!prototype && base !== null) prototype = base === "a-part.abstract.parts" ? partsByHostname[base] : lookup(base)
  if (base !== null && !prototype && base !== "a-part.abstract.parts") throw new Error("Missing base " + base + " for " + hostname)
  if (prototype) link(prototype)
  Object.setPrototypeOf(owner, prototype ?? null)
  linking.delete(owner)
  linked.add(owner)
 }
 for (const owner of names.keys()) link(owner)
 if (node) module.exports = _
 _.boot()

 function runCLI(cmd) {
  /** Enables easy quitting from the command line interface. */
  const exit = (c, m) => { m && console.log(`\n${c ? "error: " : ""}${m}\n`); process.exit(c) }

  /** Enables platform-agnostic path operations. */
  const Path = require('path')

  /** The path to the kireji web framework node package. */
  const packagePath = __dirname

  // We now have enough information for the version command.
  if (cmd === "--version" || cmd === "-v") {

   // Don't support arguments.
   if (args.length)
    exit(1, `unknown argument ${args[0]}`)

   // Close by reporting the current version of the framework.
   exit(0, `kireji ${kirejiVersion}`)
  }

  const schema = packed?.schema ?? require("./schema.kireji.json")
  const /** @type {ConfigSchema} */ configSchema = structuredClone(schema)
  function wordWrap(text, width = 72, indent = 0) {
   return text.split(/\s+/).reduce((lines, word) => {
    const last = lines[lines.length - 1]
    if (!last || (last + " " + word).length > width - (lines.length === 1 ? indent : 0)) lines.push((last ? "".padStart(indent) : "") + word)
    else lines[lines.length - 1] += " " + word
    return lines
   }, []).join("\n");
  }
  /** Converts the naming convention from schema property key to terminal option. */
  const camelCaseToKebabCase = camelCase => {
   // TODO: implement underscore marker for dash-separated number.
   const caseGroups = [...camelCase.match(/[A-Z0-9]+|[a-z]+/g)]
   const mergedGroups = caseGroups.reduce((merged, group, index) => {
    const lowercase = group.toLowerCase()
    if (lowercase === group && index) {
     const previousGroup = merged.pop()
     if (previousGroup.length === 1) merged.push(previousGroup + lowercase)
     else merged.push(previousGroup.slice(0, -1), previousGroup.slice(-1) + lowercase)
    } else merged.push(lowercase)
    return merged
   }, [])
   return mergedGroups.join("-")
  }

  /** A collection of ANSI color codes for adding color to terminal log output. */
  const logColor = {
   dim: "\x1b[2m",
   bold: "\x1b[1m",
   none: "\x1b[0m",
   value: "\x1b[38;2;79;193;255m",
   action: "\x1b[38;2;153;122;0m",
   keyword: "\x1b[38;2;197;134;192m",
   accessor: "\x1b[38;2;156;220;254m",
  }

  // We now have enough information for the help command.
  if (!cmd || cmd === "--help" || cmd === "-h") {

   // Don't support arguments.
   if (args.length)
    exit(1, `unknown argument ${args[0]}`)

   // Close with a stylized help message.
   exit(0, `${logColor.dim}kireji${logColor.none}${logColor.keyword} [options]${logColor.none}       Displays information about the kireji framework.
   ${logColor.keyword}--help${logColor.none} ${logColor.dim}or${logColor.none} ${logColor.keyword}-h${logColor.none}${logColor.dim}..........${logColor.none}Displays this page.
   ${logColor.keyword}--version${logColor.none} ${logColor.dim}or${logColor.none} ${logColor.keyword}-v${logColor.none}${logColor.dim}.......${logColor.none}Shows the current kireji version.\n\n
  ${logColor.dim}kireji${logColor.none} init${logColor.keyword} [options]${logColor.none}  Initializes an empty project.
   ${logColor.keyword}--example${logColor.none}${logColor.dim}.............${logColor.none}Initializes a project with example content.\n\n
  ${logColor.dim}kireji${logColor.none} build ${logColor.keyword}[options]${logColor.none} Builds a project artifact.
  ${Object.entries(configSchema.properties).map(([schemaKey, { description }]) => ` ${logColor.keyword}--${(camelCaseToKebabCase(schemaKey) + logColor.none + logColor.dim).padEnd(28, ".")}${logColor.none}${wordWrap(description, 79, 23)}`).join("\n")}`)
  }

  /** Enables file system operations. */
  const FS = require('fs')

  function findProject(path) {
   for (;;) {
    const file = Path.join(path, "kireji.json")
    if (FS.existsSync(file) && FS.statSync(Path.join(path, "src"), { throwIfNoEntry: false })?.isDirectory())
     return [path, JSON.parse(FS.readFileSync(file, "utf8"))]
    const parent = Path.dirname(path)
    if (parent === path) return ["", {}]
    path = parent
   }
  }
  const [projectPath, projectConfig] = findProject(process.cwd())

  // We now have enough information to initialize a new project.
  if (cmd === "init") {

   /** If true, the new project should contain example content. */
   const createExample = args[0] === "--example" && !!args.shift()

   // Don't support other arguments.
   if (args.length)
    exit(1, `unknown argument ${args[0]}`)

   // Disallow initializing an existing project.
   if (projectPath)
    exit(1, `can't initialize - already in an initialized kireji project`)

   // TODO: clone the hello world project.
   exit(1, createExample ? "example content not available yet" : "init not implemented yet")
  }

  // Make the build command the only other supported command.
  if (cmd !== "build")
   exit(1, `"${cmd}" is not a kireji command. see 'kireji --help'`)

  // Don't build if the project root wasn't detected.
  if (!projectPath)
   exit(1, `not a kireji project (or any of the parent directories)`)

  const buildConfig = {}
  const options = Object.create(null)
  for (const [key, field] of Object.entries(configSchema.properties)) {
   field.terminalKey = camelCaseToKebabCase(key)
   options[field.terminalKey] = { type: "string" }
  }
  let terminal
  try {
   terminal = require("node:util").parseArgs({ options, args }).values
  } catch (error) {
   exit(1, error.message)
  }

  for (const key of Object.keys(projectConfig))
   if (!Object.hasOwn(configSchema.properties, key)) exit(1, "Unsupported property in kireji.json: " + key)

  for (const [key, field] of Object.entries(configSchema.properties)) {
   const option = "--" + field.terminalKey
   const raw = terminal[field.terminalKey]
   const required = configSchema.required.includes(key)
   if (!field.description || !required && field.default == null)
    exit(1, "Missing schema description or default for " + key)
   if (field.type === "array" && field.items?.type !== "string" || field.oneOf && field.type !== "string")
    exit(1, "Unsupported schema for " + key)

   let value = projectConfig[key] ?? (required ? undefined : field.default)
   if (raw !== undefined) {
    switch (field.type) {
     case "boolean": value = raw === "true" ? true : raw === "false" ? false : raw; break
     case "array": value = raw.split(","); break
     case "number":
     case "integer": value = raw.trim() ? Number(raw) : NaN; break
     default: value = raw
    }
   }
   if (value === undefined) exit(1, "Supply " + key + " in kireji.json or use " + option)
   const valid = {
    boolean: typeof value === "boolean",
    string: typeof value === "string",
    number: Number.isFinite(value),
    integer: Number.isInteger(value),
    array: Array.isArray(value) && value.length >= (field.minItems ?? 0) && value.every(item => typeof item === "string")
   }
   if (!Object.hasOwn(valid, field.type) || !valid[field.type])
    exit(1, option + " expects " + field.type)
   if (field.oneOf && !field.oneOf.some(choice => choice.const === value))
    exit(1, option + " expects one of " + field.oneOf.map(choice => choice.const).join(", "))
   if (field.buildOnly) buildConfig[key] = value
   else config[key] = value
  }

  const projectName = Path.basename(projectPath)
  if (!/^\d+\.\d+$/.test(config.version)) exit(1, "Expected version <major>.<patch>")
  if (buildConfig.mapping) exit(1, "Source maps are not implemented yet")
  const ETag = JSON.stringify(config.version + "." + require("node:crypto").randomUUID())

  if (!packed) {
   const declarations = [false, true].map(buildOnly => {
    const lines = ["declare interface " + (buildOnly ? "IKirejiBuildConfig" : "IKirejiConfig") + " {"]
    for (const [key, field] of Object.entries(configSchema.properties)) {
     if (!!field.buildOnly !== buildOnly) continue
     const type = field.oneOf?.map(option => JSON.stringify(option.const)).join(" | ")
      ?? ({ integer: "number", array: "string[]" }[field.type] ?? field.type)
     lines.push(" /** " + field.description + " */", " readonly " + key + ": " + type)
    }
    return [...lines, "}"].join("\n")
   })
   const types = "// This file is generated automatically at build time.\n" + declarations.join("\n")
   FS.writeFileSync(Path.join(packagePath, "config.d.ts"), types)
  }

  /** Read once, before overlaying the project. A packed CLI can build a new
   * project even when the previous project replaced a framework action. */
  function readParts(folder, prefix = "", files = []) {
   for (const item of FS.readdirSync(folder, { withFileTypes: true })) {
    const name = item.name
    if (name.startsWith(".") || name === "Icon" || name.endsWith(".ts")) continue
    const path = Path.join(folder, name)
    const key = prefix + name
    if (item.isDirectory()) {
     files.push([key, null])
     readParts(path, key + "/", files)
    } else if (item.isFile()) {
     files.push([key, FS.readFileSync(path, /\.(png|gif|bin)$/.test(name) ? "base64" : "utf8")])
    }
   }
   return files
  }

  const { gzipSync, gunzipSync } = require("node:zlib")
  const archive = files => gzipSync(JSON.stringify(files)).toString("base64")
  const restore = data => JSON.parse(gunzipSync(Buffer.from(data, "base64")).toString())
  const framework = packed?.framework ?? archive(readParts(Path.join(packagePath, "src")))
  const modules = []
  const roots = new Set([FS.realpathSync(projectPath)])
  for (const reference of buildConfig.modules) {
   if (!reference.trim()) exit(1, "Empty module path")
   const root = Path.resolve(projectPath, reference)
   const folder = Path.join(root, "src")
   const saved = packed?.modules.find(entry => entry.reference === reference)
   let data
   if (FS.existsSync(root)) {
    const real = FS.realpathSync(root)
    if (roots.has(real)) exit(1, "Duplicate module or project: " + reference)
    roots.add(real)
    if (!FS.statSync(folder, { throwIfNoEntry: false })?.isDirectory())
     exit(1, "Missing module source directory: " + folder)
    data = archive(readParts(folder))
   } else if (saved) data = saved.data
   else exit(1, "Missing module: " + reference)
   if (modules.some(entry => entry.reference === reference)) exit(1, "Duplicate module: " + reference)
   modules.push({ reference, data })
  }
  const domains = new Map()
  function domain(hostname) {
   const record = { hostname, parts: new Map(), inputs: new Map() }
   domains.set(hostname, record)
   return record
  }
  const root = domain("")
  const camel = words => words.map((word, i) => i ? word.charAt(0).toUpperCase() + word.slice(1) : word).join("")
  function partName(stem) {
   if (stem.includes(".") || !stem.includes("-")) return stem
   const words = stem.split("-")
   words.push(words.shift())
   return camel(words)
  }

  function catalogue(files, layer) {
   const owned = layer === modules.length + 1
   for (const [path, source] of files) {
    const labels = path.split("/")
    const file = labels.pop()
    const parent = domains.get(labels.reverse().join("."))
    const { parts, inputs } = parent
    if (file.endsWith(".in.js") && source !== null) {
     inputs.set(file.slice(0, -6), source)
     continue
    }
    const action = source !== null && file.endsWith(".js")
    const stem = action ? file.slice(0, -3) : file
    const suffix = action && stem.match(/_(get|set|lazy|resolve)$/)
    const kind = source === null ? "domain" : !action ? "data" : suffix ? suffix[1] : "action"
    const key = source === null ? file : partName(suffix ? stem.slice(0, -suffix[0].length) : stem)
    if (kind !== "data" && ["name", "base"].includes(key)) exit(1, path + " must be data")
    const existing = parts.get(key)
    if (key.startsWith("*") || !key) exit(1, "Reserved part name at " + path)
    const part = { kind, key, stem, source, owned, layer, path }
    if (existing) {
     const pair = ["get", "set"].includes(kind) && ["get", "set"].includes(existing.kind)
     if ((existing.layer === layer && (!pair || existing.kind === kind)) || existing.partner?.layer === layer && existing.partner.kind === kind)
      exit(1, "Clashing parts " + existing.path + " and " + path)
     if ((kind === "domain") !== (existing.kind === "domain")) exit(1, "Domain and property clash at " + path)
     if (pair) part.partner = existing.kind === kind ? existing.partner : existing
     if (part.partner) delete part.partner.partner
    }
    if (kind === "domain") {
     const hostname = [file, ...labels].join(".")
     if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(file) || hostname.length > 253)
      exit(1, "Invalid domain " + hostname)
     part.child = domains.get(hostname) ?? domain(hostname)
    }
    parts.set(key, part)
   }
  }
  catalogue(restore(framework), 0)
  modules.forEach(({ data }, index) => catalogue(restore(data), index + 1))
  catalogue(readParts(Path.join(projectPath, "src")), modules.length + 1)

  // Input files supply parameter lists, including those inherited from a base.
  function parameters(owner, part) {
   const visited = new Set()
   while (owner && !visited.has(owner)) {
    visited.add(owner)
    if (owner.inputs.has(part.stem)) return owner.inputs.get(part.stem)
    owner = domains.get(baseName(owner.hostname, owner.parts.get("base")?.source))
   }
   return part.kind === "set" ? "value" : ""
  }

  const ownership = new Map([["e:", true]])
  function literal(owner, path) {
   const properties = []
   for (const entry of owner.parts.values()) {
    const { key } = entry
    if (entry.child && key.includes("-") && owner.parts.has(camel(key.split("-"))))
     exit(1, "Domain alias clashes with a sibling at " + path + "/" + key)
    const name = "[" + JSON.stringify(key) + "]"
    for (const part of entry.partner ? [entry, entry.partner] : [entry]) {
     const { kind, source } = part
     const accessor = kind === "get" || kind === "set"
     const label = accessor ? accessorLabel(kind, key) : key
     const id = path + "/" + label
     if (ownership.has(id)) exit(1, "Duplicate part " + id)
     ownership.set(id, part.owned)
     if (part.child) properties.push(name + ": " + literal(part.child, id))
     else if (kind === "data") {
      const json = /\.(json|gltf)$/.test(key)
      if (json) JSON.parse(source)
      const value = json ? "JSON.parse(" + JSON.stringify(source) + ")" : JSON.stringify(source)
      properties.push(name + ": " + value)
     } else if (kind === "lazy" || kind === "resolve") {
      properties.push("[" + JSON.stringify("*" + key) + "]() {\n" + source + "\n}")
     } else {
      const modifier = accessor ? kind + " " : key.endsWith("Async") ? "async " : ""
      properties.push(modifier + name + "(" + parameters(owner, part) + ") {\n" + source + "\n}")
     }
    }
   }
   return "{\n" + properties.join(",\n") + "\n}"
  }
  if (root.parts.get("boot")?.kind !== "action") exit(1, "The root boot part must be an action")
  const tree = literal(root, "e:")
  const paths = [...ownership.keys()].sort(comparePaths)
  const authorshipData = BigInt("0b" + paths.map(path => +ownership.get(path)).join("")).toString(16)
  const metadata = { kirejiVersion, projectName, ETag, config, authorshipData, framework, modules, schema }
  // Replace the whole previous payload, even when rebuilding from a packed CLI.
  const bootstrap = artifactScript()
  const payload = JSON.stringify(metadata).slice(0, -1) + ',\n "tree": ' + tree + "}"
  const start = bootstrap.indexOf("const packed = ")
  const end = bootstrap.lastIndexOf("\n // End of packed literal.")
  if (start < 0 || end <= start) exit(1, "Missing bootstrap payload boundary")
  const script = bootstrap.slice(0, start) + "const packed = " + payload + bootstrap.slice(end)
  const folder = Path.resolve(projectPath, buildConfig.outputFolder)
  const output = Path.join(folder, config.version + ".js")
  new (require("node:vm").Script)(script, { filename: output })
  FS.mkdirSync(folder, { recursive: true })
  FS.writeFileSync(output, script, { mode: 0o755 })
  console.log("Packed " + paths.length + " parts to " + output)
 }
}
ƒ()
