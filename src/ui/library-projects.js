export function createProjectControls({ node, c, actions, dialogBase, dialogResult }) {
  const bar = node("div", undefined, "project-bar"), title = node("h2"), select = node("select");
  const badge = node("span", undefined, "library-badge"), buttons = {};
  let catalog = { projects: [] };
  const label = p => (p.pinned ? "★ " : "") + p.name + (p.offline ? " · " + c("offline") : "");
  const mode = p => c(p.archive ? "linked" : "localOnly");
  bar.append(title, select, badge);
  select.addEventListener("change", () => {
    const id = select.value;
    select.value = catalog.current ?? "";
    actions.project({ action: "switch", id });
  });
  for (const key of ["manage", "add", "new"]) {
    const button = node("button", undefined, "project-" + key);
    button.addEventListener("click", () => actions.project({ action: key }));
    bar.append(button); buttons[key] = button;
  }
  function refresh(busy) {
    const p = catalog.projects.find(item => item.id === catalog.current);
    title.textContent = c("projects");
    select.setAttribute("aria-label", c("select"));
    select.title = p?.root ?? c("select");
    select.disabled = busy; select.hidden = !catalog.projects.length;
    badge.hidden = !p; badge.textContent = p ? mode(p) : "";
    for (const [key, button] of Object.entries(buttons)) {
      button.textContent = c(key); button.disabled = busy;
      button.hidden = key === "manage" && !catalog.projects.length;
    }
    select.replaceChildren();
    if (!p) select.append(new Option(c("select"), "", true, true));
    for (const item of catalog.projects) {
      const option = new Option(label(item), item.id, false, item === p);
      option.title = item.root; select.append(option);
    }
  }
  function manage() {
    const dialog = dialogBase("manage"), list = node("div", undefined, "project-list");
    dialog.append(node("p", c("projectsHelp")), list);
    let choice = null;
    for (const [index, p] of catalog.projects.entries()) {
      const row = node("article"), tools = node("div", undefined, "library-row-actions");
      row.append(node("strong", (p.id === catalog.current ? "✓ " : "") + label(p) + " · " + mode(p)), node("small", p.root), tools);
      for (const action of ["switch", "rename", "pin", "up", "down", "reveal", "locate", "archive", "remove"]) {
        const key = action === "pin" && p.pinned ? "unpin" : action === "archive" ? (p.archive ? "localMode" : "archiveMode") : action;
        const control = node("button", c(key), "project-" + action);
        if (action === "switch") control.disabled = p.id === catalog.current && !p.offline;
        if (action === "reveal") control.disabled = p.offline;
        if (["up", "down"].includes(action)) control.disabled = catalog.projects[index + (action === "up" ? -1 : 1)]?.pinned !== p.pinned;
        control.addEventListener("click", () => { choice = { action, id: p.id, name: p.name }; dialog.close(); });
        tools.append(control);
      }
      list.append(row);
    }
    const footer = node("footer"), done = node("button", c("confirm"));
    done.addEventListener("click", () => dialog.close()); footer.append(done); dialog.append(footer);
    return new Promise(resolve => {
      dialog.addEventListener("close", () => { dialog.remove(); resolve(choice); }, { once: true });
      dialog.showModal();
    });
  }
  async function notice(key, detail, confirm = false) {
    const dialog = dialogBase(key);
    dialog.append(node("p", detail));
    const controls = dialogResult(dialog, confirm ? key : "confirm");
    if (!confirm) controls.confirm.previousElementSibling.hidden = true;
    controls.confirm.addEventListener("click", () => dialog.close("confirm"));
    return controls.result;
  }
  async function destination({ projects, current }, name) {
    const available = projects.filter(p => !p.offline);
    if (!available.length) { await notice("addCopy", c("noTarget")); return; }
    const dialog = dialogBase("addCopy"), target = node("select"), input = node("input", undefined, "project-name");
    const check = node("input"), label = node("label"), folder = node("label", c("folderName"));
    target.setAttribute("aria-label", c("select"));
    for (const p of available) target.append(new Option(p.name + " — " + p.root, p.id, false, p.id === current));
    check.type = "checkbox"; label.append(check, document.createTextNode(c("withMedia")));
    input.type = "text"; input.id = folder.htmlFor = "project-copy-name"; input.value = name;
    dialog.append(node("p", c("copyHint")), target, folder, input, label);
    const { result, confirm } = dialogResult(dialog);
    confirm.addEventListener("click", () => { if (input.value.trim()) dialog.close("confirm"); });
    input.focus(); input.select();
    if (await result) return { id: target.value, folder: input.value.trim(), media: check.checked };
  }
  return { bar, refresh, manage, notice, destination, set(value) { catalog = value; } };
}
