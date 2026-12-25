import {
  InviteLinkError,
  createInviteUrl,
  formatWeddingDate,
  inviteFromHash,
  normalizeInvite,
  splitWeddingDate,
} from "./invite-codec.js";
import { buildMapLinks, mapQuery } from "./map-links.js";
import { PRANK_PRESETS, presetById } from "./presets.js";
import { shareCopyById, shareIconById, shareRoutePath } from "./share-options.js";

const ORIGINAL_TITLE = "合禧请帖｜把一件小事，办成终身大事";
const DEFAULT_MESSAGE = "诚邀您见证我们的幸福时刻，期待与您分享这份喜悦。";

const builderView = document.querySelector("#builder-view");
const inviteView = document.querySelector("#invite-view");
const errorView = document.querySelector("#error-view");
const form = document.querySelector("#invite-form");
const formError = document.querySelector("#form-error");
const messageInput = document.querySelector("#message");
const messageCount = document.querySelector("#message-count");
const personAInput = document.querySelector("#person-a");
const personBInput = document.querySelector("#person-b");
const inviteStage = document.querySelector("#invite-stage");
const welcomePage = document.querySelector("#welcome-page");
const contentPage = document.querySelector("#content-page");
const toast = document.querySelector("#toast");
const inviteMusic = document.querySelector("#invite-music");
const musicToggle = document.querySelector("#music-toggle");
const musicStatus = document.querySelector("#music-status");

let activeInvite = null;
let activePage = "welcome";
let toastTimer = null;
let pointerStart = null;
let musicDisabledByUser = false;
let musicErrorToastAt = 0;
const activeShareIcon = shareIconById(document.documentElement.dataset.shareIcon);
const activeShareCopy = shareCopyById(document.documentElement.dataset.shareCopy);

function byId(id) {
  return document.getElementById(id);
}

function setText(id, value) {
  const element = byId(id);
  if (element) element.textContent = value;
}

function projectRootUrl() {
  const url = new URL(document.documentElement.dataset.base || "./", window.location.href);
  url.search = "";
  url.hash = "";
  return url;
}

function iconUrl(icon) {
  return new URL(icon.path, projectRootUrl()).href;
}

function selectedSharePresentation() {
  const fields = new FormData(form);
  return {
    icon: shareIconById(fields.get("shareIcon")),
    copy: shareCopyById(fields.get("shareCopy")),
  };
}

function updateBuilderSharePreview() {
  const { icon, copy } = selectedSharePresentation();
  const previewImage = byId("share-preview-image");
  if (previewImage) previewImage.src = iconUrl(icon);

  const personA = personAInput.value.trim();
  const personB = personBInput.value.trim();
  setText("share-preview-title", personA && personB ? `${personA}与${personB}的婚礼请帖` : "一份专属婚礼请帖");
  setText("share-preview-description", copy.text);
}

function setupSharePresentation() {
  document.querySelectorAll("[data-builder-link]").forEach((link) => {
    link.href = projectRootUrl().href;
  });

  document.querySelectorAll("[data-icon-preview]").forEach((image) => {
    image.src = iconUrl(shareIconById(image.dataset.iconPreview));
  });

  document.querySelectorAll('input[name="shareIcon"]').forEach((input) => {
    input.checked = input.value === activeShareIcon.id;
  });
  document.querySelectorAll('input[name="shareCopy"]').forEach((input) => {
    input.checked = input.value === activeShareCopy.id;
  });

  const welcomeIcon = byId("welcome-share-icon");
  if (welcomeIcon) welcomeIcon.src = iconUrl(activeShareIcon);
  updateBuilderSharePreview();
}

function setupPresets() {
  const grid = byId("preset-grid");
  if (!grid) return;
  for (const preset of PRANK_PRESETS) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "preset-button";
    button.dataset.preset = preset.id;
    const emoji = document.createElement("span");
    emoji.className = "preset-emoji";
    emoji.setAttribute("aria-hidden", "true");
    emoji.textContent = preset.emoji;
    const copy = document.createElement("span");
    copy.className = "preset-copy";
    const strong = document.createElement("strong");
    strong.textContent = preset.label;
    const small = document.createElement("small");
    small.textContent = preset.subtitle;
    copy.append(strong, small);
    button.append(emoji, copy);
    button.addEventListener("click", () => applyPreset(preset.id));
    grid.append(button);
  }
}

function applyPreset(id) {
  const preset = presetById(id);
  if (!preset) return;
  const values = preset.build(new Date());
  for (const [name, value] of Object.entries(values)) {
    const field = form.elements.namedItem(name);
    if (field) field.value = value;
  }
  messageCount.value = String(Array.from(messageInput.value).length);
  document.querySelectorAll("[data-preset]").forEach((button) => {
    button.classList.toggle("active", button.dataset.preset === id);
  });
  clearFormError();
  updateBuilderSharePreview();
  showToast(id === "custom" ? "已清空，可以自由发挥了" : `已填入「${preset.label}」，改改地点就能发`);
}

function setView(view) {
  if (view !== "invite" && inviteMusic && !inviteMusic.paused) inviteMusic.pause();
  document.body.dataset.view = view;
  builderView.hidden = view !== "builder";
  inviteView.hidden = view !== "invite";
  errorView.hidden = view !== "error";
}

function updateMusicControl() {
  if (!inviteMusic || !musicToggle || !musicStatus) return;
  const isPlaying = !inviteMusic.paused && !inviteMusic.ended;
  musicToggle.classList.toggle("is-playing", isPlaying);
  musicToggle.setAttribute("aria-pressed", String(isPlaying));
  musicToggle.setAttribute("aria-label", isPlaying ? "暂停背景音乐" : "播放背景音乐");
  musicStatus.textContent = isPlaying ? "背景音乐正在播放" : "背景音乐已暂停";
}

function showMusicError() {
  if (document.body.dataset.view !== "invite") return;
  const now = Date.now();
  if (now - musicErrorToastAt < 2500) return;
  musicErrorToastAt = now;
  showToast("背景音乐暂时无法播放，请稍后重试");
}

async function playInviteMusic({ reportError = false } = {}) {
  if (!inviteMusic || document.body.dataset.view !== "invite" || musicDisabledByUser) return false;
  inviteMusic.volume = 0.38;
  try {
    await inviteMusic.play();
    updateMusicControl();
    return true;
  } catch {
    updateMusicControl();
    if (reportError) showMusicError();
    return false;
  }
}

function toggleInviteMusic() {
  if (!inviteMusic) return;
  if (!inviteMusic.paused) {
    musicDisabledByUser = true;
    inviteMusic.pause();
    return;
  }
  musicDisabledByUser = false;
  void playInviteMusic({ reportError: true });
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  if (toastTimer) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("show"), 3200);
}

function valuesFromForm() {
  const fields = new FormData(form);
  return normalizeInvite({
    personA: fields.get("personA"),
    personB: fields.get("personB"),
    date: fields.get("date"),
    time: fields.get("time"),
    venue: fields.get("venue"),
    address: fields.get("address"),
    message: fields.get("message") || DEFAULT_MESSAGE,
    coords: fields.get("coords"),
    reason: fields.get("reason"),
    gift: fields.get("gift"),
  });
}

function showFormError(message) {
  formError.textContent = message;
  formError.hidden = false;
  formError.scrollIntoView({ block: "center", behavior: "smooth" });
}

function clearFormError() {
  formError.textContent = "";
  formError.hidden = true;
}

function showBuilder() {
  activeInvite = null;
  activePage = "welcome";
  document.title = ORIGINAL_TITLE;
  setView("builder");
  window.scrollTo({ top: 0, behavior: "instant" });
}

function setPage(page, { focus = true } = {}) {
  if (!activeInvite || (page !== "welcome" && page !== "content")) return;
  activePage = page;
  inviteStage.dataset.page = page;

  const showingWelcome = page === "welcome";
  welcomePage.setAttribute("aria-hidden", String(!showingWelcome));
  contentPage.setAttribute("aria-hidden", String(showingWelcome));
  welcomePage.inert = !showingWelcome;
  contentPage.inert = showingWelcome;
  if (showingWelcome) welcomePage.scrollTop = 0;
  else {
    contentPage.scrollTop = 0;
    // 点击、键盘或上滑开启详情都属于用户手势，可用于解除移动端自动播放限制。
    void playInviteMusic({ reportError: true });
  }

  document.querySelectorAll("[data-page-target]").forEach((dot) => {
    const selected = dot.dataset.pageTarget === page;
    dot.classList.toggle("active", selected);
    if (selected) dot.setAttribute("aria-current", "page");
    else dot.removeAttribute("aria-current");
  });

  if (focus) {
    window.setTimeout(() => {
      const target = showingWelcome ? byId("welcome-title") : byId("content-title");
      target?.setAttribute("tabindex", "-1");
      target?.focus({ preventScroll: true });
    }, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 540);
  }
}

function populateInvite(invite) {
  const dateParts = splitWeddingDate(invite.date);
  const fullDate = formatWeddingDate(invite.date);
  const message = invite.message || DEFAULT_MESSAGE;

  setText("welcome-person-a", invite.personA);
  setText("welcome-person-b", invite.personB);
  setText("welcome-date", fullDate);
  setText("content-person-a", invite.personA);
  setText("content-person-b", invite.personB);
  setText("content-message", message);
  setText("date-year", dateParts.year);
  setText("date-month", dateParts.month);
  setText("date-day", dateParts.day);
  setText("date-full", fullDate);
  setText("content-time", invite.time || "恭候光临");
  setText("content-venue", invite.venue);
  setText("content-address", invite.address);

  byId("time-detail").hidden = !invite.time;
  byId("content-address").hidden = !invite.address;

  const reason = invite.reason || "";
  const gift = invite.gift || "";
  setText("reveal-reason", reason);
  setText("reveal-gift", gift);
  if (byId("reveal-block")) byId("reveal-block").hidden = !reason && !gift;
  if (byId("reveal-gift")) byId("reveal-gift").hidden = !gift;

  setText("map-query", mapQuery(invite));
  for (const link of buildMapLinks(invite)) {
    const anchor = byId(`map-${link.id}`);
    if (anchor) anchor.href = link.href;
  }
}

function showInvite(invite) {
  activeInvite = invite;
  populateInvite(invite);
  document.title = `${invite.personA}与${invite.personB}的婚礼请帖｜合禧`;
  setView("invite");
  setPage("welcome", { focus: false });
  void playInviteMusic();
}

function showLinkError(error) {
  activeInvite = null;
  document.title = `请帖链接错误｜合禧`;
  setText("link-error-message", error instanceof Error ? error.message : "专属链接无法识别。");
  setView("error");
}

function handleLocation() {
  if (!window.location.hash) {
    showBuilder();
    return;
  }
  try {
    const invite = inviteFromHash(window.location.hash);
    if (!invite) {
      showBuilder();
      return;
    }
    showInvite(invite);
  } catch (error) {
    showLinkError(error);
  }
}

function returnToBuilder() {
  window.location.assign(projectRootUrl().href);
}

async function copyText(value) {
  if (navigator.clipboard?.writeText && window.isSecureContext) {
    await navigator.clipboard.writeText(value);
    return;
  }
  const textarea = document.createElement("textarea");
  textarea.value = value;
  textarea.setAttribute("readonly", "");
  textarea.className = "clipboard-fallback";
  document.body.appendChild(textarea);
  textarea.select();
  const copied = document.execCommand("copy");
  textarea.remove();
  if (!copied) throw new Error("copy failed");
}

function currentShareUrl() {
  if (!activeInvite) throw new InviteLinkError("当前没有可分享的请帖。", "NO_ACTIVE_INVITE");
  const currentRoute = new URL(shareRoutePath(activeShareIcon.id, activeShareCopy.id), projectRootUrl());
  return createInviteUrl(currentRoute, activeInvite);
}

async function copyInviteLink() {
  try {
    await copyText(currentShareUrl());
    showToast("专属链接已复制；来宾打开后会从欢迎封面开始");
  } catch {
    showToast("复制没有成功，请从浏览器地址栏复制完整网址");
  }
}

async function shareInvite() {
  if (!activeInvite) return;
  const shareData = {
    title: `${activeInvite.personA}与${activeInvite.personB}的婚礼请帖`,
    text: activeShareCopy.text,
    url: currentShareUrl(),
  };

  if (navigator.share) {
    try {
      await navigator.share(shareData);
      showToast("分享面板已打开");
      return;
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
    }
  }

  try {
    await copyText(shareData.url);
    showToast("链接已复制，也可以点击微信右上角 ··· 发送给朋友");
  } catch {
    showToast("请从浏览器地址栏复制完整网址后分享");
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  clearFormError();

  if (!form.checkValidity()) {
    form.reportValidity();
    const firstInvalid = form.querySelector(":invalid");
    firstInvalid?.focus();
    return;
  }

  try {
    const invite = valuesFromForm();
    const { icon, copy } = selectedSharePresentation();
    const routeUrl = new URL(shareRoutePath(icon.id, copy.id), projectRootUrl());
    const shareUrl = createInviteUrl(routeUrl, invite);
    window.location.assign(shareUrl);
  } catch (error) {
    showFormError(error instanceof Error ? error.message : "生成失败，请检查填写内容。");
  }
});

messageInput.addEventListener("input", () => {
  messageCount.value = String(Array.from(messageInput.value).length);
});

form.addEventListener("change", (event) => {
  if (event.target.matches('input[name="shareIcon"], input[name="shareCopy"]')) updateBuilderSharePreview();
});
personAInput.addEventListener("input", updateBuilderSharePreview);
personBInput.addEventListener("input", updateBuilderSharePreview);

byId("quick-fill").addEventListener("click", () => {
  const options = PRANK_PRESETS.filter((preset) => preset.id !== "custom");
  const picked = options[Math.floor(Math.random() * options.length)];
  applyPreset(picked.id);
});

byId("open-invite").addEventListener("click", () => setPage("content"));
musicToggle?.addEventListener("click", toggleInviteMusic);
inviteMusic?.addEventListener("play", updateMusicControl);
inviteMusic?.addEventListener("pause", updateMusicControl);
inviteMusic?.addEventListener("error", showMusicError);
byId("back-to-cover").addEventListener("click", () => setPage("welcome"));
byId("content-share-top").addEventListener("click", shareInvite);
byId("share-invite").addEventListener("click", shareInvite);
byId("copy-link").addEventListener("click", copyInviteLink);
byId("make-mine").addEventListener("click", returnToBuilder);
byId("return-builder").addEventListener("click", returnToBuilder);

document.querySelectorAll("[data-page-target]").forEach((button) => {
  button.addEventListener("click", () => setPage(button.dataset.pageTarget));
});

inviteStage.addEventListener("pointerdown", (event) => {
  pointerStart = { x: event.clientX, y: event.clientY };
});

inviteStage.addEventListener("pointerup", (event) => {
  if (!pointerStart) return;
  const deltaX = event.clientX - pointerStart.x;
  const deltaY = event.clientY - pointerStart.y;
  pointerStart = null;
  if (Math.abs(deltaY) < 58 || Math.abs(deltaY) < Math.abs(deltaX) * 0.75) return;
  if (activePage === "welcome" && deltaY < 0) setPage("content");
  if (activePage === "content" && deltaY > 0 && contentPage.scrollTop <= 2) setPage("welcome");
});

window.addEventListener("keydown", (event) => {
  if (document.body.dataset.view !== "invite") return;
  if ((event.key === "ArrowDown" || event.key === "PageDown") && activePage === "welcome") {
    event.preventDefault();
    setPage("content");
  }
  if ((event.key === "ArrowUp" || event.key === "PageUp" || event.key === "Escape") && activePage === "content") {
    event.preventDefault();
    setPage("welcome");
  }
});

window.addEventListener("hashchange", handleLocation);
window.addEventListener("popstate", handleLocation);

setupSharePresentation();
setupPresets();
handleLocation();
