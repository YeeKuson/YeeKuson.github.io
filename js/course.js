"use strict";

const yearNodes = document.querySelectorAll("[data-current-year]");
const tocContainers = Array.from(document.querySelectorAll("[data-auto-toc]"));
const generatedHeadings = Array.from(
  document.querySelectorAll(".course-article [data-toc-heading][id]"),
);

if (tocContainers.length > 0 && generatedHeadings.length > 0) {
  tocContainers.forEach((container) => {
    const list = container.querySelector("ol");
    if (!list) return;

    const items = generatedHeadings.map((heading) => {
      const item = document.createElement("li");
      const link = document.createElement("a");
      item.className = `toc-level-${heading.tagName.toLowerCase()}`;
      link.href = `#${heading.id}`;
      link.textContent = heading.textContent.trim();
      item.append(link);
      return item;
    });
    list.replaceChildren(...items);
  });
}

const tocLinks = Array.from(document.querySelectorAll("[data-course-toc] a"));
const courseSections =
  generatedHeadings.length > 0
    ? generatedHeadings
    : Array.from(document.querySelectorAll("[data-course-section]"));

yearNodes.forEach((node) => {
  node.textContent = String(new Date().getFullYear());
});

const header = document.querySelector(".site-header");
const desktopToc = document.querySelector(".course-toc");
const mobileToc = document.querySelector(".mobile-toc");
const summary = mobileToc.querySelector("summary");
const chapter = document.createElement("span");
summary.replaceChildren("目录", chapter);
mobileToc.classList.add("is-sticky");

function revealTocLink(container) {
  const current = container.querySelector(".is-active");
  if (!current || !current.offsetHeight) return;
  const list = container === mobileToc ? mobileToc.querySelector("ol") : container;
  const item = current.getBoundingClientRect();
  const bounds = list.getBoundingClientRect();
  const labelHeight = container.querySelector(".toc-label")?.offsetHeight || 0;
  if (item.top < bounds.top + labelHeight || item.bottom > bounds.bottom) {
    list.scrollTop += item.top - bounds.top - (bounds.height - item.height - labelHeight) / 2;
  }
}

mobileToc.addEventListener("toggle", () => {
  if (mobileToc.open) revealTocLink(mobileToc);
});

document.addEventListener("click", (event) => {
  if (mobileToc.open && (!mobileToc.contains(event.target) || event.target.closest("a"))) {
    mobileToc.open = false;
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && mobileToc.open) {
    mobileToc.open = false;
    summary.focus({ preventScroll: true });
  }
});

mobileToc.addEventListener("focusout", (event) => {
  if (event.relatedTarget && !mobileToc.contains(event.relatedTarget)) mobileToc.open = false;
});

let activeSection;
function updateReadingState() {
  const distance = document.documentElement.scrollHeight - window.innerHeight;
  const progress = distance > 0 ? Math.min(1, Math.max(0, window.scrollY / distance)) : 1;
  const referenceLine = header.offsetHeight + summary.offsetHeight + 36;
  let current = courseSections[0];
  for (const section of courseSections) {
    if (section.getBoundingClientRect().top > referenceLine) break;
    current = section;
  }
  if (window.scrollY >= distance - 2) current = courseSections.at(-1);
  header.style.setProperty("--progress", progress);
  if (!current || current === activeSection) return;
  activeSection = current;
  for (const link of tocLinks) {
    const active = link.hash === `#${current.id}`;
    link.classList.toggle("is-active", active);
    if (active) {
      link.setAttribute("aria-current", "location");
      chapter.textContent = link.textContent;
    } else {
      link.removeAttribute("aria-current");
    }
  }
  revealTocLink(desktopToc);
}

let framePending = false;
function scheduleTocUpdate() {
  if (framePending) return;
  framePending = true;
  window.requestAnimationFrame(() => {
    updateReadingState();
    framePending = false;
  });
}

// Only tables with horizontal overflow need a separate keyboard stop.
const tables = document.querySelectorAll(".course-table-wrap");
function updateTableFocus() {
  tables.forEach((table) => {
    if (table.scrollWidth > table.clientWidth) table.tabIndex = 0;
    else table.removeAttribute("tabindex");
  });
}

if (tables.length) {
  updateTableFocus();
  window.addEventListener("resize", updateTableFocus, { passive: true });
}

// The Feishu export contains both labels and list items. Keep the full row clickable.
document.querySelectorAll(".course-checklist li").forEach((item) => {
  const label = document.createElement("label");
  label.className = "course-check-item";
  label.append(...item.childNodes);
  item.append(label);
});
document.querySelectorAll(".course-check-item input").forEach((box) => {
  box.disabled = false;
  box.removeAttribute("aria-label");
});

document.querySelectorAll(".course-section pre > code").forEach((code) => {
  const pre = code.parentElement;
  const group = document.createElement("div");
  group.className = "snippet";
  const button = document.createElement("button");
  button.type = "button";
  button.className = "copy-code";
  button.textContent = "复制";
  button.setAttribute("aria-live", "polite");
  pre.before(group);
  group.append(pre, button);
  let timer;
  button.addEventListener("click", async () => {
    clearTimeout(timer);
    try {
      await navigator.clipboard.writeText(code.textContent);
      button.textContent = "已复制";
    } catch {
      const range = document.createRange();
      range.selectNodeContents(code);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      button.textContent = "请手动复制";
    }
    timer = setTimeout(() => { button.textContent = "复制"; }, 2400);
  });
});

function enableFigures() {
  const figures = document.querySelectorAll(".course-figure > img");
  if (!figures.length || !window.HTMLDialogElement) return;

  const viewer = document.createElement("dialog");
  viewer.className = "image-viewer";
  viewer.setAttribute("aria-label", "查看配图");
  viewer.innerHTML = `
    <div class="viewer-tools">
      <span>点击图片放大</span>
      <button type="button" class="icon-button" aria-label="关闭配图">×</button>
    </div>
    <div class="viewer-canvas">
      <button type="button" aria-label="放大配图" aria-pressed="false"><img alt="" /></button>
    </div>`;
  document.body.append(viewer);

  const canvas = viewer.querySelector(".viewer-canvas");
  const zoom = canvas.querySelector("button");
  const image = zoom.querySelector("img");
  const hint = viewer.querySelector(".viewer-tools span");
  viewer.querySelector(".icon-button").addEventListener("click", () => viewer.close());
  viewer.addEventListener("click", (event) => {
    if (event.target === viewer) viewer.close();
  });
  zoom.addEventListener("click", (event) => {
    const bounds = image.getBoundingClientRect();
    const x = event.detail ? (event.clientX - bounds.left) / bounds.width : 0.5;
    const y = event.detail ? (event.clientY - bounds.top) / bounds.height : 0.5;
    const expand = zoom.getAttribute("aria-pressed") !== "true";
    zoom.setAttribute("aria-pressed", String(expand));
    hint.textContent = expand ? "滚动查看，点击图片缩小" : "点击图片放大";
    if (expand) {
      image.style.width = Math.max(image.naturalWidth, bounds.width * 1.75) + "px";
      canvas.scrollLeft = image.width * x - canvas.clientWidth / 2;
      canvas.scrollTop = image.height * y - canvas.clientHeight / 2;
    } else {
      image.style.width = "";
    }
  });

  figures.forEach((source) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "figure-open";
    button.setAttribute("aria-label", `查看大图，${source.alt}`);
    button.setAttribute("aria-haspopup", "dialog");
    source.before(button);
    button.append(source);
    button.addEventListener("click", () => {
      image.src = source.currentSrc || source.src;
      image.alt = source.alt;
      image.style.width = "";
      hint.textContent = "点击图片放大";
      zoom.setAttribute("aria-pressed", "false");
      viewer.showModal();
    });
  });
}

enableFigures();
updateReadingState();
window.addEventListener("scroll", scheduleTocUpdate, { passive: true });
window.addEventListener("resize", scheduleTocUpdate, { passive: true });
window.addEventListener("pageshow", scheduleTocUpdate);
