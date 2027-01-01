const fs = require("node:fs")
const {join} = require("node:path")

module.exports = function installStudio(framework, studio) {
 const editor = join(framework, "src/app/kireji/editor")
 const read = file => fs.readFileSync(file,"utf8")
 const write = (file,text) => fs.writeFileSync(file,text)
 const source = name => read(join(__dirname,name))
 const patch = (file,from,to) => {
  const original = read(file)
  if (!original.includes(from)) throw Error("Missing Studio adapter target in " + file)
  write(file, original.replace(from, () => to))
 }
 require("./tabs.cjs")(editor,studio)
 write(join(editor,"../title"),read(join(studio,"title")))
 write(join(editor,"../description_get.js"),read(join(studio,"description_resolve.js")).replace("${projectName}", "${_.subdomain}"))
 write(join(editor,"crumbs.html_get.js"),source("crumbs.js"))
 write(join(editor,"sections/component-list/part.html_get.js"),source("inspector.js"))
 fs.appendFileSync(join(editor,"part.css_get.js"), " + " + JSON.stringify(source("studio.css")))
 const viewer = join(editor,"code-view.html_get.js")
 write(viewer,source("resource-view.js")+"\n"+read(viewer))
 // Removing children from a live collection shifts every following index.
 patch(join(editor,"tab-group/view-update.js"),"tabContainer.children[i].remove()", "tabContainer.lastElementChild.remove()")
 patch(join(framework,"src/parts/core/client/clicks-block.js"),"POINTER_EVENT.preventDefault()",
  'if (POINTER_EVENT.target.closest("#kireji_app .image-view a[download]")) return\nPOINTER_EVENT.preventDefault()')
 // The old boot code reads the previous index before assigning the current one.
 // Collect project paths at pack time, independent of runtime traversal order.
 patch(join(framework,"lib/pack.js"),'echo(FS.readFileSync(bootPath, "utf-8"), bootPath)',
  'echo("const projectPaths = new Set(" + JSON.stringify(canonicalComponentPathList.filter(key => ownershipMap.get(key))) + ");\\n" + FS.readFileSync(bootPath, "utf-8"), bootPath)')
 patch(join(framework,"lib/boot.js"),'value: ownershipBits[allComponents.length - 1] === "1" ? "project" : "framework"',
  'get() { return projectPaths.has(component.path) ? "project" : "framework" }')
}
