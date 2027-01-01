// Migrate the 0.22 snapshot inside the temporary recovery tree.
const fs = require("node:fs")
const {join} = require("node:path")
module.exports = function installTheme(framework, demo) {
 const read = file => fs.readFileSync(file,"utf8")
 const write = (file,text) => fs.writeFileSync(file,text)
 const core = join(framework,"src/parts/core")
 const theme = join(core,"theme")
 fs.renameSync(join(core,"era"),theme)
 fs.renameSync(join(theme,"vintage"),join(theme,"nostalgic"))
 const schema = join(framework,"schema.kireji.json")
 const options = JSON.parse(read(schema))
 delete options.properties.includeEra
 options.properties.includeTheme = require("../schema.kireji.json").properties.includeTheme
 write(schema,JSON.stringify(options,null,1))

 for (const root of [framework,demo]) {
  const src = join(root,"src")
  for (const name of fs.readdirSync(src,{recursive:true})) {
   if (!/\.(js|css)$/.test(name)) continue
   const file = join(src,name)
   const original = read(file)
   const updated = original.replace(/\bEra\b/g,"Theme").replaceAll("includeEra","includeTheme")
    .replaceAll("era-css","theme-css").replace(/\.vintage\b/g,".nostalgic")
   if (updated !== original) write(file,updated)
  }
  const landing = join(src,"landing-model.json")
  const model = JSON.parse(read(landing))
  model.parts.core.theme = model.parts.core.era
  delete model.parts.core.era
  write(landing,JSON.stringify(model,null,1))
 }
 // Preserve canonical component indices and the core mix factor order for existing URLs.
 for (const name of ["pack.js","boot.js"]) {
  const file = join(framework,"lib",name)
  const owner = name === "pack.js" ? 'host === "core.parts"' : 'componentOwner.host === "core.parts"'
  const key = expr => '(' + owner + ' && ' + expr + ' === "theme" ? "era" : ' + expr + ')'
  write(file,read(file).replace(/(a(?:\.name)?)\.localeCompare\((b(?:\.name)?),/g,
   (_,a,b)=>key(a)+".localeCompare("+key(b)+","))
 }
 const manifest = join(theme,"part.json")
 const part = JSON.parse(read(manifest))
 part.name = "Theme"
 write(manifest,JSON.stringify(part,null,1))
 write(join(theme,"title"),"Theme")
 write(join(theme,"description"),"Choose the desktop appearance shared by all applications.")
 write(join(theme,"nostalgic/title"),"Nostalgic")
 for (const option of ["modern","nostalgic"]) write(join(theme,option,"id"),"theme-control")
 write(join(theme,"part.html_get.js"),read(join(__dirname,"theme-select.js")))
 write(join(theme,"point.js"),'Theme.model = TARGET_ELEMENT.value')
 write(join(theme,"view-update.js"),`Q("#theme-css").textContent = Theme["part.css"]
// The menu is detached while closed. Keep it in sync on history navigation.
const control = Menu.element?.querySelector("#theme-control")
if (control) control.value = Theme.arm.subdomain`)
 const clicks = join(core,"client/clicks-block.js")
 write(clicks,'if (POINTER_EVENT.target.closest?.("#theme-control")) return\n'+read(clicks))
 const css = join(framework,"src/part.css_get.js")
 fs.appendFileSync(css," + " + JSON.stringify(read(join(__dirname,"theme.css"))))
}
