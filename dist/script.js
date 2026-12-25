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

    if (radio.checked) {
      radio.checked = false;
    } else {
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

    if (chk.checked) {
      chk.checked = false;
    } else {
      chk.checked = true;
    }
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
  { icon = "assets/dialogs/mb_ico_question.png", onYes = null } = {},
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
    icon: "assets/dialogs/mb_ico_question.png",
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

document.addEventListener("click", (e) => {
  if (!e.target.closest(".tw-combo")) {
    document.querySelectorAll(".tw-combo.is-open").forEach((c) => {
      c.classList.remove("is-open");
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
