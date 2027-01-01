const image = KirejiTabGroup.activeTab.component
const isImage = c => c.kind === "data" && /\.(png|gif)$/i.test(c.name)
if (isImage(image)) {
 const siblings = Object.values(image[".."].value.components).filter(isImage)
 const index = siblings.indexOf(image)
 const name = HTML.sanitizeAttr(image.name)
 const url = "data:image/" + image.name.split(".").pop() + ";base64," + image.value
 const arrow = (step,label,symbol) => {
  const next = siblings[(index+step+siblings.length)%siblings.length]
  return `<button aria-label="${label}" title="${HTML.sanitizeAttr(next.name)}" ${siblings.length === 1 ? "disabled" : KirejiEditor.pointAttr("point",next.index)}>${symbol}</button>`
 }
 return `<figure class="image-view"><figcaption>${arrow(-1,"Previous image","‹")}<span>${index+1} / ${siblings.length}</span>${arrow(1,"Next image","›")}<a download="${name}" href="${url}">Download</a></figcaption><img alt="${name}" src="${url}"></figure>`
}
if (image.kind === "data" && typeof image.value === "object") {
 const source = JSON.stringify(image.value,null,1)
 // Bound DOM size for scenes with thousands of lines. Preserve the full text.
 if (source.length > 100000 || source.split("\n",2001).length > 2000) {
  const chunks = source.match(/(?:[^\n]*\n|[^\n]+$){1,100}/g)
  return '<section id="code-viewer" class="studio-large">'+chunks.map(chunk=>'<code>'+HTML.sanitizeAttr(chunk)+'</code>').join("")+'</section>'
 }
 const lines = source.split("\n").map(line => line.replace(/("(?:\\.|[^"\\])*")(:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g, (token,str,colon)=>{
  const kind = str ? colon ? "key" : "string" : token==="null" ? "null" : /true|false/.test(token) ? "boolean" : "number"
  return `<span class="json-${kind}">${HTML.sanitizeAttr(str ?? token)}</span>${colon || ""}`
 }))
 return '<section id="code-viewer">'+lines.map((line,i)=>`<span class="code-line"><span class="line-number">${i+1}</span><code>${line}</code></span>`).join("")+'</section>'
}
