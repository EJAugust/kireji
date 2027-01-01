const selected = KirejiTabGroup.activeTab?.component
if (!selected) return ""
const owner = selected.kind === "part" ? selected.value : selected[".."].value
const ancestors = []
for (let item = selected[".."]; item; item = item[".."])
 ancestors.unshift(`<button ${KirejiEditor.pointAttr("point", item.index)}>${HTML.sanitizeAttr(item.name || "Root")}</button>`)
return `<img class="studio-icon" src="${owner.placeholderImage("part.png")}" alt="">
<div class="studio-heading"><div><small>${selected.kind === "part" ? "domain" : selected.kind}</small>
<strong>${HTML.sanitizeAttr(selected.name || "Root")}</strong></div>
<nav aria-label="Parent domains">${ancestors.join(" / ") || "Root domain"}</nav></div>`
