/**
 * kireji.js is the CommonJS bin and the template for every artifact.
 * Keep these types ambient for its JSDoc. The package types entry points
 * separately to src/type.d.ts. The interfaces describe lexical bindings.
 *
 * ƒ starts with a null packed slot in the checkout. Only the CLI runs there.
 * A build replaces that slot with a literal. Keep the end marker in sync
 * with runCLI. Repacking replaces the whole payload including the old tree.
 * artifactScript() restores the shebang and invocation around ƒ.toString().
 * No eval, proxy, or filesystem access is needed to boot a packed tree.
 *
 * Node main recognizes explicit CLI commands even when packed. Otherwise
 * it boots the app. CommonJS imports export the root. A document selects
 * the client and a browser context without one selects the offline server.
 * The framework boot action delegates to require("") when provided. The
 * HTTP server, offline worker logic, state mapping and IDE remain part work.
 */
interface KirejiBootstrap extends KirejiScope {
 readonly packed: KirejiPayload | null
 readonly _: KirejiPayload["tree"] | undefined
 readonly environment: "node-cli" | "node-main" | "node-module" | "offline-server" | "client"
 readonly args: string[]
 readonly kirejiVersion: string
 artifactScript(): string
 runCLI(cmd?: string): void
}

/** Fields available to packed actions via the surrounding function scope. */
interface KirejiPayload {
 readonly tree: KirejiRoot & Record<string, unknown>
 readonly projectName: string
 /** Version of the framework that built the artifact. */
 readonly kirejiVersion: string
 /** Quoted project version plus a random UUID shared by all hosts. */
 readonly ETag: `"${string}"`
 readonly config: IKirejiConfig
 /** The full schema lets a standalone build parse options including build-only keys. */
 readonly schema: ConfigSchema
 /** Base64 gzip archives of BuildFile[] retain shadowed sources for offline repacking. */
 readonly framework: string
 readonly modules: { reference: string, data: string }[]
 /** Hexadecimal ownership bits. See BuildIndexes for ordering. */
 readonly authorshipData: string
}

/**
 * --version/-v and --help/-h work before project discovery. init and
 * init --example are placeholders. The README's version and example
 * spellings are stale. Unpacking and source maps remain unimplemented.
 *
 * Find the nearest ancestor with kireji.json and src/. Parse errors stop
 * discovery. Build resolves each option from CLI, then project, then schema.
 * Required values may come from either input. Every CLI option takes a
 * string, including true/false and comma-separated lists without trimming.
 * Version must be major.patch because it names the output file.
 *
 * Edit schema.kireji.json to change defaults, docs and signatures. Only
 * checkout builds regenerate config.d.ts, before enumerating parts. A packed
 * CLI writes only the artifact. Build-only values stay out of runtime config.
 */
interface KirejiCLI {
 readonly projectPath: string
 readonly projectConfig: Record<string, unknown>
 readonly configSchema: ConfigSchema
 readonly config: IKirejiConfig
 readonly buildConfig: IKirejiBuildConfig
 exit(code: number, message?: unknown): never
 camelCaseToKebabCase(schemaKey: string): string
 readParts(folder: string, prefix?: string, files?: BuildFile[]): BuildFile[]
 catalogue(files: BuildFile[], layer: number): void
 literal(owner: BuildDomain, path: CanonicalPartPath): string
}

/**
 * Draft-07 subset consumed by runCLI and the declaration generator.
 * Only strings support oneOf. Integer becomes number in config.d.ts.
 * Objects, null and arrays of other types cannot be supplied as options.
 */
type PropertySchema = {
 description: string
 /** Excludes mapping and outputFolder from the eventual runtime config. */
 buildOnly?: boolean
 /** Added in memory for build. Help computes the spelling independently. */
 terminalKey?: string
} & (
 | { type: "string", default?: string, oneOf?: { const: string, description?: string }[] }
 | { type: "boolean", default?: boolean }
 | { type: "number" | "integer", default?: number }
 | { type: "array", items: { type: "string" }, minItems?: number, default?: string[] }
)

/** Every property outside required must supply a non-null default. */
type ConfigSchema = Omit<import("json-schema-typed").JSONSchema.Object, "properties" | "required"> & {
 type: "object"
 properties: Record<string, PropertySchema>
 required: string[]
 additionalProperties: false
}

/** Valid project input when no CLI overrides are supplied. */
type KirejiProjectConfig = Pick<IKirejiConfig, "version" | "defaultHostname" | "publicHostnames">
 & Partial<IKirejiConfig & IKirejiBuildConfig>

type KirejiLogMethod = "log" | "warn" | "debug" | "error" | "groupCollapsed" | "groupEnd" | "table"
type KirejiLogListener = (verbosity: number, data: unknown[], method: KirejiLogMethod) => void
type KirejiServerRow = (first: unknown, second: unknown, third: unknown) => void

/** The packed bootstrap announces the version, project, ETag and environment at verbosity 1. */
interface KirejiScope {
 readonly welcomeMessage: string
 log(verbosity: number, ...data: unknown[]): void
 warn(...data: unknown[]): void
 debug(...data: unknown[]): void
 error(...data: unknown[]): void
 /**
  * Warnings and errors always reach the console. Other methods require a
  * node-* environment or debug mode and verbosity <= config.verbosity.
  * Only console output gets the offline-server prefix. Listeners receive
  * even filtered events. Nested logging skips listener dispatch. A throwing
  * listener currently leaves the reentry guard set.
  */
 logAny(verbosity: number, data: unknown[], method: KirejiLogMethod): void
 /** Set membership deduplicates callbacks. Suppression only silences the reentry warning. */
 logAttach(callback: KirejiLogListener, suppressLoopWarning?: boolean): void
 logDetach(callback: KirejiLogListener): void
 /** Groups synchronously at the given verbosity. A thrown callback skips groupEnd. */
 logScope<T>(verbosity: number, label: string, callback: (log: (...data: unknown[]) => void) => T): T
 logScope(verbosity: number, label: string): undefined
 /** Formats three columns with RSS in MiB on Node, at verbosity zero. */
 logServerScope<T>(first: unknown, second: unknown, third: unknown, callback: (log: KirejiServerRow) => T): T
 /**
  * Skips over-threshold calls before dispatch. Tables include controllers
  * only, abbreviate long paths and switch to scientific notation at 10^15.
  * The RID formatting helpers and full IPartAny type still need restoring.
  */
 logEntropy(verbosity: number, ...domains: { isController: boolean, path: string, cardinality: bigint }[]): void
}

/**
 * Slash-separated path relative to src/. Directories precede descendants.
 * Ignore dotfiles, Icon, TypeScript and special entries. Text uses UTF-8,
 * png/gif/bin use base64, json/gltf become values during literal evaluation.
 */
type BuildFile = [path: string, source: string | null]

/**
 * The root hostname is "". example.com maps to src/com/example and
 * _.com.example. Merge framework, ordered local modules, then project.
 * Directories merge. An accessor pair can have different authors. Same-layer
 * collisions fail. Names containing dots retain their extensions. For a
 * hyphenated file stem, rotate the first word to the end before camel-casing.
 * Directory labels retain their spelling and must fit DNS length limits.
 */
interface BuildDomain {
 hostname: string
 parts: Map<string, BuildPart>
 /** .in.js files supply raw parameter lists by stem, inherited through base. */
 inputs: Map<string, string>
}

/**
 * name and base must be data. Async suffixes select async methods. _lazy.js
 * and legacy _resolve.js both emit a starred method without touching disk.
 * Hydration converts it into a getter caching on the first receiver.
 */
interface BuildPart {
 kind: "domain" | "action" | "data" | "get" | "set" | "lazy" | "resolve"
 key: string
 stem: string
 path: string
 source: string | null
 layer: number
 owned: boolean
 child?: BuildDomain
 partner?: BuildPart
}

type CanonicalPartPath = "e:" | `e:/${string}`

/**
 * Build and hydration must use the same comparePaths and accessorLabel.
 * Sort canonical paths numerically with English collation and a code-unit
 * tie break. The first path occupies the most significant bit. The root
 * belongs to the project. Modules share the framework bit. Count get and set separately, lazy once without
 * its star, and omit input files. Index own descriptors before inheritance
 * so getters stay cold and inherited parts consume no additional bits.
 *
 * An unqualified base descends from the current domain. One trailing dot
 * selects the root, further dots ascend one level each. ~ means abstract.parts.
 * The default a-part.~ falls back to null while the root type is absent.
 * Explicit unresolved bases fail during hydration. Standard prototypes share
 * inherited child objects. Virtual child clones are still pending.
 */
interface BuildIndexes {
 partsByHostname: Record<string, object>
 ownershipMap: Map<CanonicalPartPath, boolean>
}
