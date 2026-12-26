"use strict";

const header = document.querySelector("[data-header]");
const navigationLinks = Array.from(document.querySelectorAll("[data-nav-link]"));
const sections = Array.from(document.querySelectorAll("main .section-anchor"));
const yearNodes = document.querySelectorAll("[data-current-year]");
let activeDialog = null;
let dialogTrigger = null;

const qrProfiles = {
  wechat: {
    label: "微信公众号",
    title: "扫码关注海绵朋克",
    src: "assets/qrcodes/wechat-official.jpg",
    alt: "海绵朋克微信公众号二维码",
    description: "长篇实践记录、方法总结和阶段性思考。",
  },
  channels: {
    label: "微信视频号",
    title: "扫码关注海绵朋克",
    src: "assets/qrcodes/wechat-channels.jpg",
    alt: "海绵朋克的微信视频号名片与二维码",
    description: "使用微信扫一扫，关注海绵朋克的视频号。",
  },
  xiaohongshu: {
    label: "小红书",
    title: "扫码找到朋克海绵",
    src: "assets/qrcodes/xiaohongshu.jpg",
    alt: "朋克海绵的小红书账号卡片和二维码，小红书号 95571840715",
    description: "朋克海绵 · 小红书号 95571840715",
  },
  bilibili: {
    label: "哔哩哔哩（B 站）",
    title: "創造故事的樂老闆",
    src: "assets/qrcodes/bilibili.jpg",
    alt: "B 站账号創造故事的樂老闆的名片与二维码",
    description: "保存账号名片，使用哔哩哔哩 App 扫码查看 UP 主。",
  },
  douyin: {
    label: "抖音",
    title: "樂の師.",
    src: "assets/qrcodes/douyin.jpg",
    alt: "抖音账号樂の師.的名片与抖音码，抖音号 leshi52508",
    description: "抖音号：leshi52508。保存账号名片，使用抖音扫一扫。",
  },
};

const grid = document.querySelector(".course-grid");
const entries = Array.from(grid.querySelectorAll(".course-card"), (card) => {
  const title = card.querySelector("h3").textContent;
  const type = card.dataset.kind === "course" ? "课程" : "文章";
  const game = card.hasAttribute("data-game");
  return {
    card, title, game,
    keywords: [
      type, game ? "游戏" : "", title, card.dataset.keywords,
      card.querySelector("p").textContent, card.querySelector(".course-card-top").textContent,
    ].join(" ").toLowerCase(),
  };
});

const filters = Array.from(document.querySelectorAll("[data-filter]"), (button) => {
  const kind = button.dataset.filter;
  const label = button.textContent;
  const matches = entries.filter(({ card, game }) =>
    kind === "all" || card.dataset.kind === kind || (kind === "game" && game),
  );
  const count = document.createElement("small");
  count.textContent = matches.length;
  button.append(count);
  const filter = { button, kind, label, matches };
  button.addEventListener("click", () => filterEntries(filter));
  return filter;
});
document.querySelector(".course-filters").hidden = false;

function filterEntries(filter) {
  entries.forEach((entry) => { entry.card.hidden = !filter.matches.includes(entry); });
  grid.dataset.filter = filter.kind;
  filters.forEach((item) => item.button.setAttribute("aria-pressed", String(item === filter)));
  document.querySelector("[data-filter-status]").textContent = `显示 ${filter.matches.length} 篇内容`;
  schedulePageUpdate();
}

const display = document.querySelector(".pad-screen text");
const homeLabel = display.textContent;
const keypad = document.querySelector(".keypad");

keypad.querySelectorAll("button").forEach((key) => {
  const filter = filters.find((item) => item.kind === key.dataset.jump);
  const legend = filter ? `${filter.label} · ${filter.matches.length}` : "站内搜索";
  key.disabled = false;
  const showKey = () => { display.textContent = legend; };
  const resetKey = () => { display.textContent = homeLabel; };
  key.addEventListener("pointerenter", showKey);
  key.addEventListener("pointerleave", resetKey);
  key.addEventListener("focus", showKey);
  key.addEventListener("blur", resetKey);
});

document.querySelectorAll("[data-jump]").forEach((button) => {
  button.addEventListener("click", () => {
    const filter = filters.find((item) => item.kind === button.dataset.jump);
    if (!filter) return;
    if (activeDialog) closeDialog();
    filterEntries(filter);
    filter.button.focus({ preventScroll: true });
    document.getElementById("courses").scrollIntoView();
  });
});

const searchDialog = document.getElementById("search-dialog");
const searchInput = searchDialog.querySelector("input");
const searchResults = searchDialog.querySelector(".search-results");
const searchCount = searchDialog.querySelector(".search-count");
const searchToggle = document.querySelector(".search-toggle");
const shortcut = searchToggle.querySelector("kbd");
if (/Mac|iPad|iPhone/.test(navigator.platform)) shortcut.textContent = "⌘ K";
searchToggle.setAttribute("aria-label", `搜索 ${shortcut.textContent}，查找课程与文章`);

function updateSearch() {
  const terms = searchInput.value.trim().toLowerCase().split(/\s+/);
  const matches = entries.filter(({ keywords }) => terms.every((term) => keywords.includes(term)));
  searchCount.textContent = matches.length ? `共 ${matches.length} 篇内容` : "没有找到相关内容，换个词试试。";
  searchResults.replaceChildren(...matches.map(({ card, title }) => {
    const link = document.createElement("a");
    link.setAttribute("href", card.querySelector("a").getAttribute("href"));
    const cover = document.createElement("img");
    cover.src = card.querySelector("img").src;
    cover.alt = "";
    link.append(cover, title);
    return link;
  }));
  searchResults.scrollTop = 0;
}

searchInput.addEventListener("input", updateSearch);
searchResults.addEventListener("click", (event) => {
  if (event.target.closest("a") && !event.ctrlKey && !event.metaKey && !event.shiftKey) closeDialog();
});
searchDialog.addEventListener("keydown", (event) => {
  if (event.isComposing) return;
  if (event.key === "Enter" && event.target === searchInput) {
    event.preventDefault();
    searchResults.firstElementChild?.click();
  }
  if (!["ArrowDown", "ArrowUp"].includes(event.key)) return;
  const links = [searchInput, ...searchResults.children];
  const index = links.indexOf(event.target);
  if (index < 0) return;
  event.preventDefault();
  links[(index + (event.key === "ArrowDown" ? 1 : -1) + links.length) % links.length].focus();
});

document.querySelectorAll("[data-open-dialog]").forEach((button) => { button.hidden = false; });

function updateCurrentYear() {
  const currentYear = String(new Date().getFullYear());
  yearNodes.forEach((node) => {
    node.textContent = currentYear;
  });
}

let currentSection;
function updatePageState() {
  if (header) header.classList.toggle("is-scrolled", window.scrollY > 12);
  if (navigationLinks.length === 0 || sections.length === 0) return;

  const referenceLine = Math.max(100, window.innerHeight * 0.28);
  let activeId = sections[0].id;
  sections.forEach((section) => {
    if (section.getBoundingClientRect().top <= referenceLine) activeId = section.id;
  });

  if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) {
    activeId = sections[sections.length - 1].id;
  }

  if (activeId === currentSection) return;
  currentSection = activeId;
  navigationLinks.forEach((link) => {
    const isActive = link.getAttribute("href") === `#${activeId}`;
    link.classList.toggle("is-active", isActive);
    if (isActive) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
}

function getFocusableElements(dialog) {
  return Array.from(dialog.querySelectorAll('input, a[href], button:not([disabled]):not([data-dialog-backdrop])'))
    .filter((element) => element.getClientRects().length);
}

function setBackgroundInert(inert) {
  document.querySelectorAll(".skip-link, .site-header, main, .site-footer").forEach((element) => {
    element.inert = inert;
  });
}

function closeDialog(dialog = activeDialog) {
  if (!dialog) return;
  dialog.classList.remove("is-open");
  dialog.hidden = true;
  setBackgroundInert(false);
  activeDialog = null;
  dialogTrigger?.focus({ preventScroll: true });
  dialogTrigger = null;
}

function openDialog(dialog, trigger) {
  if (!dialog) return;
  if (activeDialog) closeDialog();
  dialogTrigger = trigger;
  activeDialog = dialog;
  if (dialog === searchDialog) {
    searchInput.value = "";
    updateSearch();
  }
  dialog.hidden = false;
  const scroller = dialog.querySelector(".dialog-scroll, .qr-content");
  if (scroller) scroller.scrollTop = 0;
  setBackgroundInert(true);
  getFocusableElements(dialog)[0]?.focus({ preventScroll: true });
  window.requestAnimationFrame(() => {
    if (activeDialog === dialog) dialog.classList.add("is-open");
  });
}

function configureQrDialog(profileName) {
  const profile = qrProfiles[profileName];
  const dialog = document.getElementById("qr-dialog");
  if (!profile || !dialog) return dialog;
  dialog.querySelector("[data-qr-label]").textContent = profile.label;
  dialog.querySelector("[data-qr-title]").textContent = profile.title;
  const image = dialog.querySelector("[data-qr-image]");
  image.src = profile.src;
  image.alt = profile.alt;
  dialog.querySelector("[data-qr-original]").href = profile.src;
  dialog.querySelector("[data-qr-description]").textContent = profile.description;
  return dialog;
}

document.addEventListener("click", (event) => {
  const dialogButton = event.target.closest("[data-open-dialog]");
  if (dialogButton) {
    openDialog(document.getElementById(dialogButton.dataset.openDialog), dialogButton);
    return;
  }

  const qrButton = event.target.closest("[data-open-qr]");
  if (qrButton) {
    openDialog(configureQrDialog(qrButton.dataset.openQr), qrButton);
    return;
  }

  if (event.target.closest("[data-close-dialog]")) closeDialog();
});

document.addEventListener("keydown", (event) => {
  if (event.isComposing) return;
  if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === "k") {
    event.preventDefault();
    if (!activeDialog) openDialog(searchDialog, document.activeElement === document.body ? searchToggle : document.activeElement);
    else if (activeDialog === searchDialog) searchInput.select();
    return;
  }
  if (!activeDialog) return;
  if (event.key === "Escape") {
    event.preventDefault();
    closeDialog();
    return;
  }
  if (event.key !== "Tab") return;
  const focusable = getFocusableElements(activeDialog);
  if (focusable.length === 0) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
});

let framePending = false;
function schedulePageUpdate() {
  if (framePending) return;
  framePending = true;
  window.requestAnimationFrame(() => {
    updatePageState();
    framePending = false;
  });
}

updateCurrentYear();
updatePageState();
window.addEventListener("scroll", schedulePageUpdate, { passive: true });
window.addEventListener("resize", schedulePageUpdate, { passive: true });
