// Keep the 0.22 tab model and permutation order so saved URLs still work.
// Calculate plane sizes and offsets with the live mix and Studio factors.
const fs = require("node:fs")
const {join} = require("node:path")
module.exports = function installTabs(editor, studio) {
 const tabs = join(editor, "tab-group")
 const read = path => fs.readFileSync(path, "utf8")
 const mix = file => read(join(__dirname, "../src/parts/abstract/a-mix", file)).replaceAll("thisMix", "space")
 const factor = name => read(join(studio, "editor/tab-group", name, "cardinality-compute.js"))
  .replaceAll(/\bthis(?:Arrangement|Domain|TabItem)\b/g, "this")
 const replace = (file, pattern, value) => {
  const path = join(tabs, file)
  const source = read(path)
  if (!pattern.test(source)) throw Error("Missing tab adapter target in " + file)
  fs.writeFileSync(path, source.replace(pattern, () => value))
 }
 const space = `
 const space = {
  metaspace: { cardinality: this.maxTabCount + 1n, modelFromRID: Number },
  maxCount: this.maxTabCount,
  factors: [],
  [Symbol.iterator]() { return this.factors[Symbol.iterator]() },
  split(RID_IN) { ${mix("metaspace-split.js")} }
 }
 // Payloads occupy the low places, followed by arrangement, active, preview.
 for (let i = 0; i < this.maxTabCount; i++)
  space.factors.push({ label: String(i), cardinality: this.payloadCardinality,
   computeCardinality(CONTEXT) { ${factor("a-item")} } })
 space.factors.push(
  { label: "arrangement", parent: space, subjectCount: BigInt(allComponents.length),
    planeCardinalities: new Map(), computeCardinality(CONTEXT) { ${factor("arrangement")} } },
  { label: "active", computeCardinality(CONTEXT) { ${factor("active")} } },
  { label: "preview", computeCardinality(CONTEXT) { ${factor("preview")} } }
 )
 ${mix("build.js").replace("lazy()", "resolve()")}
 const total = space.cardinality
 this.tabSpace = space
 for (const [count, sizes] of space.factorCardinalities.entries()) {
  this.tabOffsets[count] = space.metaOffsets[count]
  this.permutationSizes[count] = sizes.arrangement
  this.payloadSizes[count] = space.placeValues[count].arrangement
 }
 return total`
 replace("build.js", /tabBitDepths: \{[^}]+\}/, "tabSpace: { writable: true, value: null }")
 replace("build.js", /\/\/ Memoize the permutation data\.[\s\S]*?return cardinality/, space)
 for (const file of ["RID-distribute.js", "RID-model-from.js"])
  replace(file, /let estimate = KirejiTabGroup.tabBitDepths[\s\S]*?return estimate/, `const count = KirejiTabGroup.tabSpace.split(RID_IN)
 RID_IN -= KirejiTabGroup.tabOffsets[count]
 return count`)
}
