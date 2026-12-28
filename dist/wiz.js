(function () {
  const scriptSrc = document.currentScript?.src || "";
  const defaultBase = scriptSrc
    ? new URL("./assets/", scriptSrc).href
    : "./dist/assets/";

  window.WIZ_ASSET_BASE = window.WIZ_ASSET_BASE || defaultBase;
  if (!window.WIZ_ASSET_BASE.endsWith("/")) {
    window.WIZ_ASSET_BASE += "/";
  }

  window.wizAsset = function (relativePath) {
    return window.WIZ_ASSET_BASE + String(relativePath).replace(/^\/+/, "");
  };
})();

const scrollerTarget = document.querySelector(".tw-list");
const rail = document.getElementById("twScroller");
const thumb = document.getElementById("twScrollerThumb");

if (scrollerTarget && rail && thumb) {
  let dragging = false;
  let startY = 0;
  let startTop = 0;

  const getMaxScroll = () =>
    Math.max(0, scrollerTarget.scrollHeight - scrollerTarget.clientHeight);
  const getMaxTop = () => Math.max(0, rail.clientHeight - thumb.offsetHeight);

  const syncThumb = () => {
    const maxS = getMaxScroll();
    const ratio = maxS > 0 ? scrollerTarget.scrollTop / maxS : 0;
    thumb.style.top = `${ratio * getMaxTop()}px`;
  };

  const scrollToThumb = (top) => {
    const maxT = getMaxTop();
    const clamped = Math.max(0, Math.min(maxT, top));
    thumb.style.top = `${clamped}px`;
    const ratio = maxT > 0 ? clamped / maxT : 0;
    scrollerTarget.scrollTop = ratio * getMaxScroll();
  };

  thumb.addEventListener("pointerdown", (e) => {
    dragging = true;
    startY = e.clientY;
    startTop = thumb.offsetTop;
    thumb.setPointerCapture(e.pointerId);
  });

  thumb.addEventListener("pointermove", (e) => {
    if (dragging) scrollToThumb(startTop + (e.clientY - startY));
  });

  thumb.addEventListener("pointerup", () => {
    dragging = false;
  });

  rail.addEventListener("pointerdown", (e) => {
    if (e.target === thumb) return;
    scrollToThumb(
      e.clientY - rail.getBoundingClientRect().top - thumb.offsetHeight / 2,
    );
  });

  scrollerTarget.addEventListener("scroll", () => {
    if (!dragging) syncThumb();
  });

  syncThumb();
}

const moreBtn = document.getElementById("moreBtn");
const moreMenu = document.getElementById("moreMenu");
const backdrop = document.getElementById("moreMenuBackdrop");

if (moreBtn && moreMenu && backdrop) {
  const closeMenu = () => {
    moreMenu.classList.remove("is-open");
    backdrop.classList.remove("is-open");
  };

  moreBtn.addEventListener("click", () => {
    const isOpen = moreMenu.classList.toggle("is-open");
    backdrop.classList.toggle("is-open", isOpen);
  });

  backdrop.addEventListener("click", closeMenu);

  moreMenu.querySelectorAll(".tw-menu-item").forEach((item) => {
    item.addEventListener("click", () => {
      console.log("Selected:", item.textContent);
      closeMenu();
    });
  });
}

document.querySelectorAll(".tw-list-item").forEach((item) => {
  const radio = item.querySelector('input[type="radio"]');
  if (!radio) return;

  item.addEventListener("click", (e) => {
    if (e.target === radio) {
      radio.dataset.wasChecked = radio.checked;
      return;
    }

    if (!radio.checked) {
      radio.checked = true;
    }
  });
});

document.querySelectorAll(".tw-list-item").forEach((item) => {
  const chk = item.querySelector('input[type="checkbox"]');
  if (!chk) return;

  item.addEventListener("click", (e) => {
    if (e.target === chk) {
      chk.dataset.wasChecked = chk.checked;
      return;
    }

    chk.checked = !chk.checked;
  });
});

document.querySelectorAll(".tw-textarea-wrap").forEach((wrap) => {
  const handle = wrap.querySelector(".tw-textarea-resize-handle");
  if (!handle) return;

  let dragging = false;
  let startY = 0;
  let startH = 0;

  handle.addEventListener("pointerdown", (e) => {
    dragging = true;
    startY = e.clientY;
    startH = wrap.offsetHeight;
    handle.setPointerCapture(e.pointerId);
    e.preventDefault();
  });

  handle.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const nextH = Math.max(52, startH + (e.clientY - startY));
    wrap.style.height = `${nextH}px`;
  });

  handle.addEventListener("pointerup", () => {
    dragging = false;
  });
});

document.querySelectorAll(".tw-slider-wrap").forEach((wrap) => {
  const slider = wrap.querySelector(".tw-slider");
  const fill = wrap.querySelector(".tw-slider-wrap-fill");
  if (!slider || !fill) return;

  const sync = () => {
    const frac = (slider.value - slider.min) / (slider.max - slider.min);
    fill.style.width = `calc(8.5px + ${frac} * (100% - 35px))`;
  };

  slider.addEventListener("input", sync);
  sync();
});

const toastEl = document.getElementById("twToast");
let toastTimer;

function showToast(msg, containerId = null) {
  if (!toastEl) return;

  const target = containerId ? document.getElementById(containerId) : null;

  if (target) {
    target.appendChild(toastEl);
    toastEl.classList.add("tw-toast-container");
  } else {
    document.body.appendChild(toastEl);
    toastEl.classList.remove("tw-toast-container");
  }

  toastEl.textContent = msg;
  toastEl.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("is-visible"), 1600);
}

const msgBackdrop = document.getElementById("msgBoxBackdrop");
const msgText = document.getElementById("msgBoxText");
const msgIcon = document.getElementById("msgBoxIcon");
const msgYes = document.getElementById("msgBoxYes");
const msgNo = document.getElementById("msgBoxNo");

let onConfirmCallback = null;

function openMsgBox(
  text,
  { icon = window.wizAsset("dialogs/mb_ico_question.png"), onYes = null } = {},
) {
  if (!msgBackdrop) return;
  msgText.textContent = text;
  msgIcon.src = icon;
  onConfirmCallback = onYes;
  msgBackdrop.classList.add("is-open");
}

function closeMsgBox() {
  if (!msgBackdrop) return;
  msgBackdrop.classList.remove("is-open");
  onConfirmCallback = null;
}

msgYes?.addEventListener("click", () => {
  if (typeof onConfirmCallback === "function") onConfirmCallback();
  closeMsgBox();
});

msgNo?.addEventListener("click", closeMsgBox);

msgBackdrop?.addEventListener("click", (e) => {
  if (e.target === msgBackdrop) closeMsgBox();
});

document.getElementById("deleteBtn")?.addEventListener("click", () => {
  openMsgBox("Delete message?", {
    icon: window.wizAsset("dialogs/mb_ico_question.png"),
    onYes: () => showToast("Message deleted", "pbContainer"),
  });
});

function toggleSeg(btn) {
  btn.parentElement
    .querySelectorAll("button")
    .forEach((b) => b.classList.remove("is-active"));
  btn.classList.add("is-active");
}

document.querySelectorAll(".tw-combo").forEach((combo) => {
  const face = combo.querySelector(".tw-combo-face");
  const opts = combo.querySelectorAll(".tw-combo-opt");

  combo.addEventListener("click", (e) => {
    const opt = e.target.closest(".tw-combo-opt");
    if (opt) {
      opts.forEach((o) => o.classList.remove("is-selected"));
      opt.classList.add("is-selected");
      if (face) face.textContent = opt.textContent;
      combo.classList.remove("is-open", "open-up");
      return;
    }

    document.querySelectorAll(".tw-combo.is-open").forEach((other) => {
      if (other !== combo) other.classList.remove("is-open", "open-up");
    });

    const willOpen = !combo.classList.contains("is-open");
    combo.classList.toggle("is-open", willOpen);

    if (willOpen) {
      const menu = combo.querySelector(".tw-combo-menu");
      const container = combo.closest(".tw-body") || document.documentElement;
      const comboRect = combo.getBoundingClientRect();
      const containerRect = container.getBoundingClientRect();

      const spaceBelow = containerRect.bottom - comboRect.bottom;
      const spaceAbove = comboRect.top - containerRect.top;
      const menuHeight = menu ? menu.offsetHeight : 0;

      combo.classList.toggle(
        "open-up",
        spaceBelow < menuHeight && spaceAbove > spaceBelow,
      );
    } else {
      combo.classList.remove("open-up");
    }
  });
});

document.addEventListener("click", (e) => {
  if (!e.target.closest(".tw-combo")) {
    document.querySelectorAll(".tw-combo.is-open").forEach((c) => {
      c.classList.remove("is-open", "open-up");
    });
  }
});

document.querySelectorAll(".tw-search-bar").forEach((bar) => {
  const input = bar.querySelector("input");
  const clearBtn = bar.querySelector(".tw-search-bar-clear");
  if (!input || !clearBtn) return;

  const syncClear = () => {
    clearBtn.classList.toggle("is-visible", input.value.length > 0);
  };

  input.addEventListener("input", syncClear);

  clearBtn.addEventListener("click", () => {
    input.value = "";
    input.focus();
    syncClear();
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });

  syncClear();
});

const pbSearch = document.getElementById("pbSearch");
const pbList = pbSearch?.closest(".tw-body")?.querySelector(".tw-list");

if (pbSearch && pbList) {
  const contacts = Array.from(pbList.querySelectorAll(".tw-list-item"));

  const emptyRow = document.createElement("li");
  emptyRow.className = "tw-list-item";
  emptyRow.style.paddingLeft = "34px";
  emptyRow.style.color = "#5a6572";
  emptyRow.style.display = "none";
  emptyRow.textContent = "No matches";
  pbList.appendChild(emptyRow);

  const filterContacts = () => {
    const query = pbSearch.value.trim().toLowerCase();
    let visibleCount = 0;

    contacts.forEach((item) => {
      const name =
        item.querySelector(".tw-list__title")?.textContent || item.textContent;
      const match = name.toLowerCase().includes(query);
      item.style.display = match ? "" : "none";
      if (match) visibleCount++;
    });

    emptyRow.style.display = visibleCount === 0 ? "flex" : "none";
    pbList.scrollTop = 0;

    pbList.dispatchEvent(new Event("scroll"));
  };

  pbSearch.addEventListener("input", filterContacts);
}

(function () {
  "use strict";

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getOverlayEls() {
    return {
      menuBackdrop:
        document.getElementById("mpMenuBackdrop") ||
        document.querySelector(".tw-menu-backdrop"),
      menuEl:
        document.getElementById("mpMenu") || document.querySelector(".tw-menu"),
      msgBackdrop:
        document.getElementById("mpMsgBackdrop") ||
        document.querySelector(".tw-msgbox-backdrop"),
      msgBox:
        document.getElementById("mpMsgBox") ||
        document.querySelector(".tw-msgbox"),
    };
  }

  function closeOverlays() {
    const { menuBackdrop, menuEl, msgBackdrop, msgBox } = getOverlayEls();
    if (menuBackdrop) menuBackdrop.classList.remove("is-open");
    if (menuEl) {
      menuEl.classList.remove("is-open");
      menuEl.innerHTML = "";
    }
    if (msgBackdrop) msgBackdrop.classList.remove("is-open");
    if (msgBox) msgBox.innerHTML = "";
  }

  function showContextMenu(items) {
    const { menuBackdrop, menuEl } = getOverlayEls();
    if (!menuBackdrop || !menuEl) return;

    closeOverlays();
    menuEl.innerHTML = "";

    items.forEach((it) => {
      const li = document.createElement("li");
      li.className = "tw-menu-item";
      li.innerHTML = `<span>${escapeHtml(it.label)}</span>${it.submenu ? '<span class="tw-list-arrow"></span>' : ""}`;
      li.addEventListener("click", (e) => {
        e.stopPropagation();
        closeOverlays();
        if (it.action) it.action();
      });
      menuEl.appendChild(li);
    });

    menuBackdrop.classList.add("is-open");
    menuEl.classList.add("is-open");
  }

  function showMessageBox({
    title,
    message,
    icon,
    alignLeft = false,
    buttons = [{ label: "OK" }],
  }) {
    const { msgBackdrop, msgBox } = getOverlayEls();
    if (!msgBackdrop || !msgBox) return;

    closeOverlays();
    msgBox.innerHTML = "";

    if (title) {
      const t = document.createElement("div");
      t.className = "mp-msgbox-title";
      t.textContent = title;
      msgBox.appendChild(t);
    }
    if (icon) {
      const img = document.createElement("img");
      img.className = "tw-msgbox-icon";
      img.src = icon;
      img.alt = "";
      msgBox.appendChild(img);
    }

    const msg = document.createElement("div");
    msg.className = `tw-msgbox-text${alignLeft ? " mp-msgbox-left" : ""}`;
    msg.textContent = message;
    msgBox.appendChild(msg);

    const acts = document.createElement("div");
    acts.className = "tw-msgbox-actions";
    buttons.forEach((b) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tw-btn-mb";
      btn.textContent = b.label;
      btn.addEventListener("click", () => {
        closeOverlays();
        if (b.onClick) b.onClick();
      });
      acts.appendChild(btn);
    });

    msgBox.appendChild(acts);
    msgBackdrop.classList.add("is-open");
  }

  function showInputDialog({
    title,
    initial = "",
    placeholder = "",
    maxLength = 24,
    okLabel = "OK",
    onSubmit,
  }) {
    const { msgBackdrop, msgBox } = getOverlayEls();
    if (!msgBackdrop || !msgBox) return;

    closeOverlays();
    msgBox.innerHTML = "";

    if (title) {
      const t = document.createElement("div");
      t.className = "mp-msgbox-title";
      t.textContent = title;
      msgBox.appendChild(t);
    }

    const input = document.createElement("input");
    input.type = "text";
    input.className = "tw-input";
    input.value = initial;
    input.placeholder = placeholder;
    input.maxLength = maxLength;
    msgBox.appendChild(input);

    const submit = () => {
      const val = input.value;
      closeOverlays();
      if (onSubmit) onSubmit(val);
    };
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") submit();
    });

    const acts = document.createElement("div");
    acts.className = "tw-msgbox-actions";

    const okBtn = document.createElement("button");
    okBtn.type = "button";
    okBtn.className = "tw-btn-mb";
    okBtn.textContent = okLabel;
    okBtn.addEventListener("click", submit);

    const cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "tw-btn-mb";
    cancelBtn.textContent = "Cancel";
    cancelBtn.addEventListener("click", closeOverlays);

    acts.append(okBtn, cancelBtn);
    msgBox.appendChild(acts);
    msgBackdrop.classList.add("is-open");
    setTimeout(() => {
      input.focus();
      input.select();
    }, 20);
  }

  function showCustomDialog({ title, content, buttons = [{ label: "Back" }] }) {
    const { msgBackdrop, msgBox } = getOverlayEls();
    if (!msgBackdrop || !msgBox) return;

    closeOverlays();
    msgBox.innerHTML = "";

    if (title) {
      const t = document.createElement("div");
      t.className = "mp-msgbox-title";
      t.textContent = title;
      msgBox.appendChild(t);
    }

    if (content) msgBox.appendChild(content);

    const acts = document.createElement("div");
    acts.className = "tw-msgbox-actions";
    buttons.forEach((b) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tw-btn-mb";
      btn.textContent = b.label;
      btn.addEventListener("click", () => {
        closeOverlays();
        if (b.onClick) b.onClick();
      });
      acts.appendChild(btn);
    });

    msgBox.appendChild(acts);
    msgBackdrop.classList.add("is-open");
  }

  document.addEventListener("DOMContentLoaded", () => {
    const { menuBackdrop, msgBackdrop } = getOverlayEls();
    if (menuBackdrop) menuBackdrop.addEventListener("click", closeOverlays);
    if (msgBackdrop) {
      msgBackdrop.addEventListener("click", (e) => {
        if (e.target === msgBackdrop) closeOverlays();
      });
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeOverlays();
  });

  window.wiz = Object.assign(window.wiz || {}, {
    assetBase: window.WIZ_ASSET_BASE,
    asset: window.wizAsset,
    escapeHtml,
    closeOverlays,
    showContextMenu,
    showMessageBox,
    showInputDialog,
    showCustomDialog,
    showToast,
  });
  window.closeOverlays = closeOverlays;
  window.showContextMenu = showContextMenu;
  window.showMessageBox = showMessageBox;
  window.showInputDialog = showInputDialog;
  window.showCustomDialog = showCustomDialog;
})();
