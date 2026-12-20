const GROUPS = [
  { key: "workspace", label: "RUANG KERJA" },
  { key: "documents", label: "ALAT DOKUMEN" },
  { key: "media", label: "UNDUH MEDIA" },
  { key: "planned", label: "TAHAP 2 (SEGERA)" },
];

export function renderSidebarCards(container, tools, activeToolId, onSelect) {
  container.innerHTML = "";

  for (const grp of GROUPS) {
    const groupTools = tools.filter((t) => t.category === grp.key);
    if (groupTools.length === 0) continue;

    const section = document.createElement("section");
    section.className = "sidebar-group";

    const heading = document.createElement("p");
    heading.className = "sidebar-group-label";
    heading.textContent = grp.label;
    section.appendChild(heading);

    for (const tool of groupTools) {
      const btn = document.createElement("button");
      btn.type = "button";
      const isPlanned = tool.execution === "planned";
      const isActive = tool.id === activeToolId;
      btn.className = `menu-card${isActive ? " is-active" : ""}${isPlanned ? " is-planned" : ""}`;
      btn.title = `${tool.initial} - ${tool.title}`;
      btn.dataset.toolId = tool.id;
      if (isActive) btn.setAttribute("aria-current", "page");
      if (isPlanned) {
        btn.disabled = true;
        btn.setAttribute("aria-disabled", "true");
      }

      const initSpan = document.createElement("span");
      initSpan.className = `menu-initial${tool.execution === "browser" ? " is-local" : ""}`;
      initSpan.textContent = tool.initial;

      const textWrap = document.createElement("span");
      textWrap.className = "menu-card-text";

      const titleSpan = document.createElement("span");
      titleSpan.className = "menu-card-title";
      titleSpan.textContent = tool.title;

      const subSpan = document.createElement("span");
      subSpan.className = "menu-card-sub";
      subSpan.textContent = tool.subtitle;

      textWrap.append(titleSpan, subSpan);
      btn.append(initSpan, textWrap);

      if (!isPlanned) {
        btn.addEventListener("click", () => onSelect(tool.id));
      }
      section.appendChild(btn);
    }

    container.appendChild(section);
  }
}
