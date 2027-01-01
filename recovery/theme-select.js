const options = Theme.subparts.map(option =>
 `<option value="${HTML.sanitizeAttr(option.subdomain)}"${option === Theme.arm ? " selected" : ""}>${HTML.sanitizeAttr(option.title)}</option>`
)
return `<span class="theme-setting"><label for="theme-control">Theme</label>
<select id="theme-control" onchange="${Theme.runtimeReference}.point(event,this)">${options.join("")}</select></span>`
