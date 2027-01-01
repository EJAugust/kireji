const domain = KirejiTabGroup.activeTab.component.value
const groups = new Map(["domain","action","lazy","accessor","data"].map(kind => [kind, new Map()]))
for (const component of Object.values(domain.components)) {
 if (!component.kind) continue
 const kind = ({ part:"domain", get:"accessor", set:"accessor", static:"lazy" })[component.kind] || component.kind
 const group = groups.get(kind)
 const label = kind === "accessor" ? actionKeyToAccessorKey(component.name) : component.name
 if (!group.has(label)) group.set(label, [])
 group.get(label).push(component)
}
const format = size => size < 1000 ? size + " B" : size < 1000000 ? (size/1000).toFixed(1)+" KB" : (size/1000000).toFixed(1)+" MB"
let result = ""
for (const [kind, group] of groups) {
 if (!group.size) continue
 result += `<h4>${kind} · ${group.size}</h4>`
 for (const [label, entries] of group) {
  const first = entries[0]
  const clone = kind === "domain" && first.value.isClone
  const icon = kind === "domain" ? `<img alt="" src="${first.value.placeholderImage("part.png")}">` :
   kind === "accessor" ? "✧" : kind === "action" ? (label.endsWith("Async") ? "⟳" : "ƒ") : kind === "lazy" ? "◇" : "≡"
  const title = HTML.sanitizeAttr(label)
  const link = c => KirejiEditor.pointAttr("point", c.index)
  const bytes = entries.reduce((n,c) => n + (c.size || 0), 0)
  result += `<div class="studio-row"><button class="studio-name" title="${title}" ${link(first)}><b>${icon}</b><span>${title}</span></button>
   <div class="studio-actions">${entries.map(c => `<button title="${c.ownership} · ${c.base ? "override" : "own"}" ${link(c)}>${kind === "accessor" ? c.kind+" " : ""}#${c.index}</button>`).join("")}</div>
   <small>${clone ? "clone" : entries.some(c => c.base) ? "override" : ""}</small>
   <small class="studio-size">${format(clone ? 0 : bytes)}</small>
   <small class="studio-owner">${[...new Set(entries.map(c=>c.ownership))].join("/")}</small></div>`
 }
}
return '<div class="studio-list">'+result+'</div>'
