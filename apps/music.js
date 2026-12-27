(function () {
  "use strict";

  const ASSETS = "../dist/assets";
  const MUSIC_DIR = `${ASSETS}/music`;

  const TRACK_FILES = [
    "Electronic.mp3",
    "Ghostly Evening Remix.mp3",
    "Night Drive.wav",
    "Time Loop.mp3",
  ];

  const EQ_PRESETS = [
    { code: "NORM", label: "Normal" },
    { code: "ROCK", label: "Rock" },
    { code: "POP", label: "Pop" },
    { code: "DANC", label: "Dance" },
    { code: "CLAS", label: "Classic" },
    { code: "JAZZ", label: "Jazz" },
    { code: "WIDE", label: "Wide" },
    { code: "DYNA", label: "Dynamic" },
    { code: "SURR", label: "Surround" },
  ];

  const REPEAT_MODES = [
    {
      id: "off",
      label: "Off",
      off: `${ASSETS}/icons/music/mp_rep_off.png`,
      on: `${ASSETS}/icons/music/mp_rep_off_on.png`,
    },
    {
      id: "all",
      label: "All",
      off: `${ASSETS}/icons/music/mp_rep_all.png`,
      on: `${ASSETS}/icons/music/mp_rep_all_on.png`,
    },
    {
      id: "one",
      label: "1",
      off: `${ASSETS}/icons/music/mp_rep_one.png`,
      on: `${ASSETS}/icons/music/mp_rep_one_on.png`,
    },
  ];

  const LIBRARY_CATEGORIES = [
    { id: "all", label: "All tracks" },
    { id: "playlists", label: "Playlists" },
    { id: "recent", label: "Recently played" },
    { id: "most", label: "Most played" },
    { id: "artists", label: "Artists" },
    { id: "albums", label: "Albums" },
    { id: "genres", label: "Genres" },
  ];

  let TRACKS = [];

  const state = {
    trackIndex: 0,
    eqIndex: 0,
    repeatIndex: 1,
    shuffle: false,
    isPlaying: false,
    isScrubbing: false,
  };

  let tlState = {
    mode: "all",
    title: "All tracks",
    groupKey: null,
    prevMode: null,
  };

  const DATA_KEY = "wiz_mp_library_data";
  let libData = {
    playlists: {},
    recent: [],
    plays: {},
  };

  const SETTINGS_KEY = "wiz_mp_settings";
  let sleepTimerId = null;
  let sleepMinutes = 0;

  const SLEEP_OPTIONS = [
    { min: 0, label: "Off" },
    { min: 5, label: "5 minutes" },
    { min: 15, label: "15 minutes" },
    { min: 30, label: "30 minutes" },
    { min: 60, label: "60 minutes" },
  ];

  const $ = (id) => document.getElementById(id);
  const audioEl = $("mpAudio");
  const fileInput = $("mpFileInput");
  const appEl = $("musicApp");

  const views = {
    nowPlaying: $("mpViewNowPlaying"),
    library: $("mpViewLibrary"),
    trackList: $("mpViewTrackList"),
    settings: $("mpViewSettings"),
  };

  function toast(msg) {
    if (typeof showToast === "function") showToast(msg, "musicApp");
  }

  function escapeHtmlSafe(str) {
    if (window.wiz?.escapeHtml) return window.wiz.escapeHtml(str);
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) sec = 0;
    const s = Math.floor(sec);
    const m = Math.floor(s / 60);
    return `${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  }

  function parseJumpTimeSec(raw) {
    const s = (raw || "").trim();
    if (!s) return null;
    if (s.includes(":")) {
      const parts = s.split(":");
      if (parts.length !== 2) return null;
      const mins = parseInt(parts[0].trim(), 10);
      const secs = parseInt(parts[1].trim(), 10);
      if (
        Number.isNaN(mins) ||
        Number.isNaN(secs) ||
        mins < 0 ||
        secs < 0 ||
        secs > 59
      ) {
        return null;
      }
      return mins * 60 + secs;
    }
    const only = parseInt(s, 10);
    return Number.isNaN(only) || only < 0 ? null : only;
  }

  function getDuration() {
    if (
      audioEl.duration &&
      Number.isFinite(audioEl.duration) &&
      audioEl.duration > 0
    ) {
      return audioEl.duration;
    }
    return TRACKS[state.trackIndex]?.duration || 0;
  }

  function extractArtUrl(picture) {
    if (!picture || !picture.data) return null;
    const mime = picture.format || picture.type || "image/jpeg";
    const bytes = new Uint8Array(picture.data);
    const blob = new Blob([bytes], { type: mime });
    return URL.createObjectURL(blob);
  }

  function readAudioDuration(objectUrl) {
    return new Promise((resolve) => {
      const probe = new Audio();
      probe.preload = "metadata";
      probe.src = objectUrl;
      const done = (val) => {
        probe.removeAttribute("src");
        probe.load();
        resolve(Number.isFinite(val) && val > 0 ? val : 0);
      };
      probe.addEventListener("loadedmetadata", () => done(probe.duration), {
        once: true,
      });
      probe.addEventListener("error", () => done(0), { once: true });
    });
  }

  function readMediaTags(file) {
    return new Promise((resolve) => {
      const fallbackTitle = file.name.replace(/\.[^.]+$/, "");
      if (!window.jsmediatags) {
        console.warn("jsmediatags lib not loaded...");
        return resolve({
          title: fallbackTitle,
          artist: "Unknown artist",
          album: "Unknown album",
          genre: "Music",
          art: null,
        });
      }
      window.jsmediatags.read(file, {
        onSuccess: ({ tags }) => {
          console.log("tags:", file.name, tags);
          resolve({
            title: tags.title?.trim() || fallbackTitle,
            artist: tags.artist?.trim() || "Unknown artist",
            album: tags.album?.trim() || "Unknown album",
            genre: tags.genre?.trim() || "Music",
            art: extractArtUrl(tags.picture),
          });
        },
        onError: (error) => {
          console.error("tag err:", file.name, error);
          resolve({
            title: fallbackTitle,
            artist: "Unknown artist",
            album: "Unknown album",
            genre: "Music",
            art: null,
          });
        },
      });
    });
  }

  function loadLibData() {
    try {
      const saved = JSON.parse(localStorage.getItem(DATA_KEY) || "null");
      if (!saved) return;
      if (saved.playlists && typeof saved.playlists === "object") {
        libData.playlists = saved.playlists;
      }
      if (Array.isArray(saved.recent)) {
        libData.recent = saved.recent;
      }
      if (saved.plays && typeof saved.plays === "object") {
        libData.plays = saved.plays;
      }
    } catch {}
  }

  function saveLibData() {
    try {
      localStorage.setItem(DATA_KEY, JSON.stringify(libData));
    } catch {}
  }

  function recordTrackPlay(track) {
    if (!track) return;
    libData.plays[track.id] = (libData.plays[track.id] || 0) + 1;
    libData.recent = [
      track.id,
      ...libData.recent.filter((id) => id !== track.id),
    ].slice(0, 20);
    saveLibData();
  }

  function openAddToPlaylistDialog(track) {
    if (!track) return;
    const names = Object.keys(libData.playlists);

    const items = [
      {
        label: "+ New playlist...",
        action: () => {
          showInputDialog({
            title: "New playlist",
            placeholder: "Playlist name",
            maxLength: 24,
            onSubmit: (raw) => {
              const name = (raw || "").trim();
              if (!name) return;
              if (!libData.playlists[name]) {
                libData.playlists[name] = [];
              }
              if (!libData.playlists[name].includes(track.id)) {
                libData.playlists[name].push(track.id);
              }
              saveLibData();
              toast(`Added to "${name}"`);
            },
          });
        },
      },
    ];

    names.forEach((name) => {
      const alreadyIn = libData.playlists[name].includes(track.id);
      items.push({
        label: alreadyIn ? `✓ ${name}` : name,
        action: () => {
          if (alreadyIn) {
            toast(`Already in "${name}"`);
          } else {
            libData.playlists[name].push(track.id);
            saveLibData();
            toast(`Added to "${name}"`);
          }
        },
      });
    });

    showContextMenu(items);
  }

  function saveSettings() {
    try {
      localStorage.setItem(
        SETTINGS_KEY,
        JSON.stringify({
          eqIndex: state.eqIndex,
          repeatIndex: state.repeatIndex,
          shuffle: state.shuffle,
        }),
      );
    } catch {}
  }

  function loadSettings() {
    try {
      const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "null");
      if (!saved) return;
      if (
        Number.isInteger(saved.eqIndex) &&
        saved.eqIndex >= 0 &&
        saved.eqIndex < EQ_PRESETS.length
      ) {
        state.eqIndex = saved.eqIndex;
      }
      if (
        Number.isInteger(saved.repeatIndex) &&
        saved.repeatIndex >= 0 &&
        saved.repeatIndex < REPEAT_MODES.length
      ) {
        state.repeatIndex = saved.repeatIndex;
      }
      if (typeof saved.shuffle === "boolean") {
        state.shuffle = saved.shuffle;
      }
    } catch {}
  }

  function setSleepTimer(min) {
    clearTimeout(sleepTimerId);
    sleepTimerId = null;
    sleepMinutes = min;

    if (min > 0) {
      sleepTimerId = setTimeout(
        () => {
          if (!audioEl.paused) audioEl.pause();
          state.isPlaying = false;
          sleepMinutes = 0;
          renderUI();
          renderSettings();
          toast("Sleep timer ended");
        },
        min * 60 * 1000,
      );
      toast(`Sleep timer: ${min} min`);
    } else {
      toast("Sleep timer off");
    }
    renderSettings();
  }

  function showView(name) {
    Object.entries(views).forEach(([key, el]) => {
      if (el) el.hidden = key !== name;
    });
    if (typeof closeOverlays === "function") closeOverlays();
  }

  function getCategoryCount(catId) {
    if (catId === "all") return TRACKS.length;
    if (catId === "artists") {
      return new Set(TRACKS.map((t) => t.artist || "Unknown artist")).size;
    }
    if (catId === "albums") {
      return new Set(TRACKS.map((t) => t.album || "Unknown album")).size;
    }
    if (catId === "genres") {
      return new Set(TRACKS.map((t) => t.genre || "Music")).size;
    }
    if (catId === "playlists") return Object.keys(libData.playlists).length;
    if (catId === "recent") {
      return libData.recent.filter((id) => TRACKS.some((t) => t.id === id))
        .length;
    }
    if (catId === "most") {
      return Object.keys(libData.plays).filter((id) =>
        TRACKS.some((t) => t.id === id),
      ).length;
    }
    return 0;
  }

  function renderLibrary() {
    const listEl = $("mpLibList");
    if (!listEl) return;
    listEl.innerHTML = "";

    LIBRARY_CATEGORIES.forEach((cat) => {
      const li = document.createElement("li");
      li.className = "tw-list-item mp-lib-row";
      const count = getCategoryCount(cat.id);

      li.innerHTML = `
        <div class="mp-lib-left">
          <span class="mp-lib-label">${escapeHtmlSafe(cat.label)}</span>
        </div>
        <span class="mp-lib-count">${count}</span>
        <span class="tw-list-arrow"></span>
      `;

      li.addEventListener("click", () => {
        openTrackList(cat.id, cat.label);
      });

      listEl.appendChild(li);
    });
  }

  function openLibrary() {
    renderLibrary();
    showView("library");
  }

  function getGroupKey(track, mode) {
    if (mode === "artists") return track.artist || "Unknown artist";
    if (mode === "albums") return track.album || "Unknown album";
    if (mode === "genres") return track.genre || "Music";
    return "";
  }

  function renderTrackList() {
    const titleEl = $("mpTrackListTitle");
    const listEl = $("mpTrackList");
    if (!listEl) return;

    titleEl.textContent = tlState.title;
    listEl.innerHTML = "";

    if (tlState.mode === "playlists") {
      const names = Object.keys(libData.playlists);

      const newLi = document.createElement("li");
      newLi.className = "tw-list-item mp-lib-row";
      newLi.innerHTML = `
        <div class="mp-lib-left">
          <span class="mp-lib-label" style="color:#7b4894;font-weight:700;">+ New playlist</span>
        </div>
      `;
      newLi.addEventListener("click", () => {
        showInputDialog({
          title: "New playlist",
          placeholder: "Playlist name",
          maxLength: 24,
          onSubmit: (raw) => {
            const name = (raw || "").trim();
            if (!name) return;
            if (!libData.playlists[name]) {
              libData.playlists[name] = [];
              saveLibData();
              toast(`Created "${name}"`);
              renderTrackList();
            } else {
              toast("Playlist already exists");
            }
          },
        });
      });
      listEl.appendChild(newLi);

      if (!names.length) return;

      names.forEach((name) => {
        const count = libData.playlists[name].filter((id) =>
          TRACKS.some((t) => t.id === id),
        ).length;
        const li = document.createElement("li");
        li.className = "tw-list-item mp-lib-row";
        li.innerHTML = `
          <div class="mp-lib-left">
            <span class="mp-lib-label">${escapeHtmlSafe(name)}</span>
          </div>
          <span class="mp-lib-count">${count}</span>
          <span class="tw-list-arrow"></span>
        `;
        li.addEventListener("click", () => {
          tlState = {
            mode: "playlist_items",
            prevMode: "playlists",
            groupKey: name,
            title: name,
          };
          renderTrackList();
        });
        listEl.appendChild(li);
      });
      return;
    }

    if (["artists", "albums", "genres"].includes(tlState.mode)) {
      const counts = new Map();
      TRACKS.forEach((t) => {
        const key = getGroupKey(t, tlState.mode);
        counts.set(key, (counts.get(key) || 0) + 1);
      });

      if (!counts.size) {
        listEl.innerHTML = `<li class="tw-list-item"><span class="mp-lib-label">Empty</span></li>`;
        return;
      }

      counts.forEach((count, label) => {
        const li = document.createElement("li");
        li.className = "tw-list-item mp-lib-row";
        li.innerHTML = `
          <div class="mp-lib-left">
            <span class="mp-lib-label">${escapeHtmlSafe(label)}</span>
          </div>
          <span class="mp-lib-count">${count}</span>
          <span class="tw-list-arrow"></span>
        `;
        li.addEventListener("click", () => {
          tlState = {
            mode: "group",
            prevMode: tlState.mode,
            groupKey: label,
            title: label,
          };
          renderTrackList();
        });
        listEl.appendChild(li);
      });
      return;
    }

    let filtered = TRACKS.map((track, index) => ({ track, index }));

    if (tlState.mode === "group" && tlState.prevMode) {
      filtered = filtered.filter(
        ({ track }) =>
          getGroupKey(track, tlState.prevMode) === tlState.groupKey,
      );
    } else if (tlState.mode === "playlist_items" && tlState.groupKey) {
      const ids = libData.playlists[tlState.groupKey] || [];
      filtered = filtered.filter(({ track }) => ids.includes(track.id));
    } else if (tlState.mode === "recent") {
      filtered = libData.recent
        .map((id) => {
          const index = TRACKS.findIndex((t) => t.id === id);
          return index >= 0 ? { track: TRACKS[index], index } : null;
        })
        .filter(Boolean);
    } else if (tlState.mode === "most") {
      filtered = filtered
        .filter(({ track }) => (libData.plays[track.id] || 0) > 0)
        .sort(
          (a, b) =>
            (libData.plays[b.track.id] || 0) - (libData.plays[a.track.id] || 0),
        );
    }

    if (!filtered.length) {
      listEl.innerHTML = `<li class="tw-list-item"><span class="mp-lib-label">No tracks</span></li>`;
      return;
    }

    filtered.forEach(({ track, index }) => {
      const li = document.createElement("li");
      const isCurrent = index === state.trackIndex;
      const subText =
        tlState.mode === "most"
          ? `${libData.plays[track.id] || 0} plays · ${track.artist || "Unknown artist"}`
          : track.artist || "Unknown artist";

      li.className = `tw-list-item mp-tl-row${isCurrent ? " is-playing" : ""}`;
      li.innerHTML = `
        <div class="mp-tl-info">
          <span class="mp-tl-title">${escapeHtmlSafe(track.title)}</span>
          <span class="mp-tl-sub">${escapeHtmlSafe(subText)}</span>
        </div>
        <span class="mp-tl-dur">${formatTime(track.duration || 0)}</span>
      `;
      li.addEventListener("click", () => {
        loadTrack(index, true);
        showView("nowPlaying");
      });
      listEl.appendChild(li);
    });
  }

  function openTrackList(catId, label) {
    tlState = {
      mode: catId,
      title: label,
      groupKey: null,
      prevMode: null,
    };
    renderTrackList();
    showView("trackList");
  }

  function renderSettings() {
    const listEl = $("mpSettingsList");
    if (!listEl) return;
    listEl.innerHTML = "";

    const rows = [
      {
        label: "Equalizer",
        value: EQ_PRESETS[state.eqIndex].label,
        arrow: true,
        onClick: () => {
          showContextMenu(
            EQ_PRESETS.map((eq, idx) => ({
              label: eq.label,
              action: () => {
                state.eqIndex = idx;
                saveSettings();
                renderUI();
                renderSettings();
                toast(`EQ: ${eq.label}`);
              },
            })),
          );
        },
      },
      {
        label: "Repeat mode",
        value: REPEAT_MODES[state.repeatIndex].label,
        arrow: true,
        onClick: () => {
          showContextMenu(
            REPEAT_MODES.map((rep, idx) => ({
              label: rep.label,
              action: () => {
                state.repeatIndex = idx;
                saveSettings();
                renderUI();
                renderSettings();
                toast(`Repeat: ${rep.label}`);
              },
            })),
          );
        },
      },
      {
        label: "Shuffle",
        value: state.shuffle ? "On" : "Off",
        arrow: false,
        onClick: () => {
          state.shuffle = !state.shuffle;
          saveSettings();
          renderUI();
          renderSettings();
          toast(state.shuffle ? "Shuffle on" : "Shuffle off");
        },
      },
      {
        label: "Sleep timer",
        value: sleepMinutes > 0 ? `${sleepMinutes} min` : "Off",
        arrow: true,
        onClick: () => {
          showContextMenu(
            SLEEP_OPTIONS.map((opt) => ({
              label: opt.label,
              action: () => setSleepTimer(opt.min),
            })),
          );
        },
      },
    ];

    rows.forEach((r) => {
      const li = document.createElement("li");
      li.className = "tw-list-item mp-set-row";
      li.innerHTML = `
        <div class="mp-set-info">
          <span class="mp-set-label">${escapeHtmlSafe(r.label)}</span>
          <span class="mp-set-val">${escapeHtmlSafe(r.value)}</span>
        </div>
        ${r.arrow ? '<span class="tw-list-arrow"></span>' : ""}
      `;
      li.addEventListener("click", r.onClick);
      listEl.appendChild(li);
    });
  }

  function openSettings() {
    renderSettings();
    showView("settings");
  }

  async function loadPreloadedTracks() {
    const loaded = [];

    for (const filename of TRACK_FILES) {
      const src = `${MUSIC_DIR}/${encodeURIComponent(filename)}`;
      const fallbackTitle = filename.replace(/\.[^.]+$/, "");

      try {
        const res = await fetch(src);
        if (!res.ok) continue;
        const blob = await res.blob();
        const file = new File([blob], filename, {
          type: blob.type || "audio/mpeg",
        });

        const [tags, duration] = await Promise.all([
          readMediaTags(file),
          readAudioDuration(src),
        ]);

        loaded.push({
          id: `preload_${filename}`,
          title: tags.title || fallbackTitle,
          artist: tags.artist || "Unknown artist",
          album: tags.album || "Unknown album",
          genre: tags.genre || "Music",
          art: tags.art,
          src,
          duration,
        });
      } catch {
        const duration = await readAudioDuration(src);
        loaded.push({
          id: `preload_${filename}`,
          title: fallbackTitle,
          artist: "Unknown artist",
          album: "Unknown album",
          genre: "Music",
          art: null,
          src,
          duration,
        });
      }
    }

    TRACKS = loaded;
    if (TRACKS.length) {
      loadTrack(0, false);
    } else {
      renderUI();
    }
  }

  async function addCustomFiles(fileList) {
    const files = Array.from(fileList || []).filter(
      (f) =>
        f.type.startsWith("audio/") ||
        /\.(mp3|wav|ogg|m4a|flac|aac)$/i.test(f.name),
    );
    if (!files.length) {
      toast("No supported audio files");
      return;
    }

    const firstNewIndex = TRACKS.length;

    for (const file of files) {
      const src = URL.createObjectURL(file);
      const [tags, duration] = await Promise.all([
        readMediaTags(file),
        readAudioDuration(src),
      ]);

      TRACKS.push({
        id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        title: tags.title,
        artist: tags.artist,
        album: tags.album,
        genre: tags.genre,
        art: tags.art,
        src,
        duration,
      });
    }

    toast(`Added ${files.length} track${files.length > 1 ? "s" : ""}`);
    loadTrack(firstNewIndex, false);
  }

  function refreshSeek(posSec, durSec) {
    const ratio = durSec > 0 ? Math.max(0, Math.min(1, posSec / durSec)) : 0;
    const fillEl = $("mpSeekFill");
    const capEl = $("mpSeekCap");
    const hitEl = $("mpSeekHit");
    const active = durSec > 0;

    hitEl.classList.toggle("is-disabled", !active);

    if (active) {
      const capW = 4;
      const endPx = Math.max(capW, Math.round(ratio * 240));
      fillEl.style.width = `${Math.max(0, endPx - capW)}px`;
      capEl.style.left = `${Math.max(0, endPx - capW)}px`;
      capEl.style.display = "block";
    } else {
      fillEl.style.width = "0px";
      capEl.style.display = "none";
    }

    $("mpTimeElapsed").textContent = formatTime(posSec);
    $("mpTimeTotal").textContent = formatTime(durSec);
  }

  function applyMarquee(titleText) {
    const el = $("mpTitle");
    const clip = el.parentElement;
    el.classList.remove("is-marquee");
    el.style.removeProperty("--marquee-dist");
    el.style.removeProperty("--marquee-dur");
    el.textContent = titleText;

    requestAnimationFrame(() => {
      const overflow = el.scrollWidth - clip.clientWidth;
      if (overflow > 4) {
        el.style.setProperty("--marquee-dist", `${-(overflow + 10)}px`);
        el.style.setProperty(
          "--marquee-dur",
          `${Math.max(5.5, (overflow + 40) / 24)}s`,
        );
        el.classList.add("is-marquee");
      }
    });
  }

  function renderUI() {
    const track = TRACKS[state.trackIndex];
    if (track) {
      applyMarquee(track.title);
      $("mpAlbum").textContent = track.album;
      $("mpArtist").textContent = track.artist;
      $("mpIndexText").textContent = `${state.trackIndex + 1}/${TRACKS.length}`;
      $("mpArtImg").src =
        track.art || `${ASSETS}/icons/music/mp_art_default.png`;
    } else {
      applyMarquee("No tracks");
      $("mpAlbum").textContent = "";
      $("mpArtist").textContent = "Add files to assets/music";
      $("mpIndexText").textContent = "0/0";
      $("mpArtImg").src = `${ASSETS}/icons/music/mp_art_default.png`;
    }

    const eq = EQ_PRESETS[state.eqIndex];
    const eqKey = eq.code.toLowerCase();
    $("mpEqOff").src = `${ASSETS}/icons/music/mp_eq_${eqKey}_off.png`;
    $("mpEqOn").src = `${ASSETS}/icons/music/mp_eq_${eqKey}_on.png`;

    const rep = REPEAT_MODES[state.repeatIndex];
    $("mpRepOff").src = rep.off;
    $("mpRepOn").src = rep.on;

    $("mpShufOff").src = state.shuffle
      ? `${ASSETS}/icons/music/mp_shuf_on.png`
      : `${ASSETS}/icons/music/mp_shuf_off.png`;
    $("mpShufOn").src = state.shuffle
      ? `${ASSETS}/icons/music/mp_shuf_on_on.png`
      : `${ASSETS}/icons/music/mp_shuf_off_on.png`;

    $("mpPlayOff").src = state.isPlaying
      ? `${ASSETS}/buttons/circular/music/mp_circ_pause_off.png`
      : `${ASSETS}/buttons/circular/music/mp_circ_play_off.png`;
    $("mpPlayOn").src = state.isPlaying
      ? `${ASSETS}/buttons/circular/music/mp_circ_pause_on.png`
      : `${ASSETS}/buttons/circular/music/mp_circ_play_on.png`;

    if (!state.isScrubbing) {
      refreshSeek(audioEl.currentTime || 0, getDuration());
    }
  }

  function loadTrack(index, autoPlay = false) {
    if (!TRACKS.length) {
      renderUI();
      return;
    }
    state.trackIndex = (index + TRACKS.length) % TRACKS.length;
    audioEl.src = TRACKS[state.trackIndex].src;
    audioEl.load();

    if (autoPlay) {
      audioEl
        .play()
        .then(() => {
          state.isPlaying = true;
          recordTrackPlay(TRACKS[state.trackIndex]);
          renderUI();
        })
        .catch(() => {
          state.isPlaying = false;
          renderUI();
        });
    } else {
      state.isPlaying = false;
      renderUI();
    }
  }

  function togglePlayPause() {
    if (!TRACKS.length) {
      toast("No tracks loaded");
      return;
    }
    if (!audioEl.getAttribute("src")) {
      loadTrack(state.trackIndex, true);
      return;
    }
    if (audioEl.paused) {
      audioEl
        .play()
        .then(() => {
          state.isPlaying = true;
          renderUI();
        })
        .catch(() => toast("Tap play to start audio"));
    } else {
      audioEl.pause();
      state.isPlaying = false;
      renderUI();
    }
  }

  function skipTrack(delta) {
    if (!TRACKS.length) return;
    let nextIdx;
    if (state.shuffle && TRACKS.length > 1) {
      do {
        nextIdx = Math.floor(Math.random() * TRACKS.length);
      } while (nextIdx === state.trackIndex);
    } else {
      nextIdx = (state.trackIndex + delta + TRACKS.length) % TRACKS.length;
    }
    loadTrack(nextIdx, state.isPlaying);
  }

  function seekBy(deltaSec) {
    const dur = getDuration();
    if (dur <= 0) return;
    const next = Math.max(
      0,
      Math.min(dur - 0.1, (audioEl.currentTime || 0) + deltaSec),
    );
    audioEl.currentTime = next;
    refreshSeek(next, dur);
  }

  function wireSkipOrHold(btn, delta) {
    let holdTimer = null;
    let repeatTimer = null;
    let didHold = false;

    const clear = () => {
      clearTimeout(holdTimer);
      clearInterval(repeatTimer);
      holdTimer = null;
      repeatTimer = null;
    };

    btn.addEventListener("pointerdown", () => {
      didHold = false;
      clear();
      holdTimer = setTimeout(() => {
        didHold = true;
        seekBy(delta * 2.5);
        repeatTimer = setInterval(() => seekBy(delta * 2.5), 220);
      }, 450);
    });

    btn.addEventListener("pointerup", () => {
      const wasHold = didHold;
      clear();
      if (!wasHold) skipTrack(delta);
    });

    btn.addEventListener("pointercancel", clear);
    btn.addEventListener("pointerleave", clear);
  }

  function initSeekBar() {
    const hit = $("mpSeekHit");
    const ratioFromEvent = (e) => {
      const rect = hit.getBoundingClientRect();
      return Math.max(
        0,
        Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)),
      );
    };

    hit.addEventListener("pointerdown", (e) => {
      const dur = getDuration();
      if (dur <= 0) return;
      e.preventDefault();
      state.isScrubbing = true;
      hit.setPointerCapture(e.pointerId);
      refreshSeek(ratioFromEvent(e) * dur, dur);
    });

    hit.addEventListener("pointermove", (e) => {
      if (!state.isScrubbing) return;
      const dur = getDuration();
      refreshSeek(ratioFromEvent(e) * dur, dur);
    });

    const finish = (e) => {
      if (!state.isScrubbing) return;
      const dur = getDuration();
      const target = ratioFromEvent(e) * dur;
      state.isScrubbing = false;
      audioEl.currentTime = target;
      refreshSeek(target, dur);
    };

    hit.addEventListener("pointerup", finish);
    hit.addEventListener("pointercancel", finish);
  }

  $("btnOpenLib")?.addEventListener("click", openLibrary);
  $("btnOpenPlist")?.addEventListener("click", () => {
    openTrackList("all", "All tracks");
  });

  $("btnLibBack")?.addEventListener("click", () => showView("nowPlaying"));
  $("btnLibSelect")?.addEventListener("click", () => {
    toast("Pick a category to browse");
  });

  $("btnTlPlay")?.addEventListener("click", () => {
    if (!TRACKS.length) return;
    loadTrack(0, true);
    showView("nowPlaying");
  });

  $("btnTlBack")?.addEventListener("click", () => {
    if (
      (tlState.mode === "group" || tlState.mode === "playlist_items") &&
      tlState.prevMode
    ) {
      const backCat = LIBRARY_CATEGORIES.find((c) => c.id === tlState.prevMode);
      openTrackList(tlState.prevMode, backCat ? backCat.label : "Library");
    } else {
      openLibrary();
    }
  });

  $("btnNpSetAs")?.addEventListener("click", () => {
    const cur = TRACKS[state.trackIndex];
    if (!cur) {
      return showMessageBox({
        title: "Music player",
        message: "No track selected",
        icon: `${ASSETS}/dialogs/mb_ico_info.png`,
      });
    }
    showContextMenu([
      {
        label: "Voice call ringtone",
        action: () => toast("Voice call ringtone set"),
      },
      { label: "Alarm tone", action: () => toast("Alarm tone set") },
      {
        label: "Message alert tone",
        action: () => toast("Message tone set"),
      },
    ]);
  });

  $("btnNpSendVia")?.addEventListener("click", () => {
    const cur = TRACKS[state.trackIndex];
    if (!cur) {
      return showMessageBox({
        title: "Music player",
        message: "No track selected",
        icon: `${ASSETS}/dialogs/mb_ico_info.png`,
      });
    }
    showMessageBox({
      message: "Not implemented",
      icon: `${ASSETS}/dialogs/mb_ico_error.png`,
    });
  });

  $("btnNpMore")?.addEventListener("click", (e) => {
    e.stopPropagation();
    const menuEl = $("mpMenu");
    if (
      menuEl &&
      (menuEl.classList.contains("is-open") || menuEl.style.display === "block")
    ) {
      if (typeof closeOverlays === "function") closeOverlays();
      return;
    }

    const cur = TRACKS[state.trackIndex];
    const items = [
      { label: "Music library", action: openLibrary },
      {
        label: "Select category",
        submenu: true,
        action: () => {
          showContextMenu(
            LIBRARY_CATEGORIES.map((cat) => ({
              label: cat.label,
              action: () => openTrackList(cat.id, cat.label),
            })),
          );
        },
      },
    ];

    if (cur) {
      items.push(
        {
          label: "Add to playlist",
          action: () => openAddToPlaylistDialog(cur),
        },
        {
          label: "Jump to track time",
          action: () => {
            const dur = getDuration();
            showInputDialog({
              title: "Jump to track time",
              initial: formatTime(audioEl.currentTime || 0),
              placeholder: "MM:SS",
              maxLength: 6,
              onSubmit: (raw) => {
                const sec = parseJumpTimeSec(raw);
                if (sec === null || sec >= dur) {
                  showMessageBox({
                    title: "Jump",
                    message:
                      "Unable to jump. Time should be shorter than playing time",
                    icon: `${ASSETS}/dialogs/mb_ico_warn.png`,
                  });
                } else {
                  audioEl.currentTime = sec;
                  refreshSeek(sec, dur);
                }
              },
            });
          },
        },
      );
    }

    items.push(
      {
        label: "Play via",
        submenu: true,
        action: () => {
          showContextMenu([
            { label: "Play via phone", action: () => toast("Play via phone") },
            {
              label: "Bluetooth stereo headset",
              action: () =>
                showMessageBox({
                  title: "Play via",
                  message:
                    "Bluetooth stereo headset disconnected.\nPlay via phone?",
                  icon: `${ASSETS}/dialogs/mb_ico_info.png`,
                }),
            },
            {
              label: "Play via speaker",
              action: () => toast("Play via speaker"),
            },
          ]);
        },
      },
      { label: "Add audio files...", action: () => fileInput?.click() },
    );

    if (cur) {
      items.push({
        label: "Details",
        action: () =>
          showMessageBox({
            title: "Details",
            icon: `${ASSETS}/dialogs/mb_ico_info.png`,
            alignLeft: true,
            message:
              `Title: ${cur.title}\n` +
              `Artist: ${cur.artist || "Unknown"}\n` +
              `Album: ${cur.album || "Unknown"}\n` +
              `Length: ${formatTime(getDuration())}`,
          }),
      });
    }

    items.push({ label: "Settings", action: openSettings });
    showContextMenu(items);
  });

  $("mpArtFrame").addEventListener("click", togglePlayPause);
  $("btnPlayPause").addEventListener("click", togglePlayPause);
  wireSkipOrHold($("btnPrev"), -1);
  wireSkipOrHold($("btnNext"), 1);

  $("btnEq").addEventListener("click", () => {
    state.eqIndex = (state.eqIndex + 1) % EQ_PRESETS.length;
    saveSettings();
    renderUI();
    toast(EQ_PRESETS[state.eqIndex].label);
  });

  $("btnRepeat").addEventListener("click", () => {
    state.repeatIndex = (state.repeatIndex + 1) % REPEAT_MODES.length;
    saveSettings();
    renderUI();
    toast(`Repeat: ${REPEAT_MODES[state.repeatIndex].label}`);
  });

  $("btnShuffle").addEventListener("click", () => {
    state.shuffle = !state.shuffle;
    saveSettings();
    renderUI();
    toast(state.shuffle ? "Shuffle on" : "Shuffle off");
  });

  $("btnSetBack")?.addEventListener("click", () => showView("nowPlaying"));
  $("btnSetReset")?.addEventListener("click", () => {
    showMessageBox({
      title: "Settings",
      message: "Reset all playback settings to default?",
      icon: `${ASSETS}/dialogs/mb_ico_question.png`,
      buttons: [
        {
          label: "Yes",
          onClick: () => {
            state.eqIndex = 0;
            state.repeatIndex = 1;
            state.shuffle = false;
            setSleepTimer(0);
            saveSettings();
            renderUI();
            renderSettings();
            toast("Settings reset");
          },
        },
        { label: "No" },
      ],
    });
  });

  if (fileInput) {
    fileInput.addEventListener("change", () => {
      addCustomFiles(fileInput.files);
      fileInput.value = "";
    });
    window.openAudioPicker = () => fileInput.click();
  }

  if (appEl) {
    appEl.addEventListener("dragover", (e) => e.preventDefault());
    appEl.addEventListener("drop", (e) => {
      e.preventDefault();
      addCustomFiles(e.dataTransfer.files);
    });
  }

  audioEl.addEventListener("timeupdate", () => {
    if (!state.isScrubbing)
      refreshSeek(audioEl.currentTime || 0, getDuration());
  });
  audioEl.addEventListener("loadedmetadata", renderUI);
  audioEl.addEventListener("play", () => {
    state.isPlaying = true;
    renderUI();
  });
  audioEl.addEventListener("pause", () => {
    state.isPlaying = false;
    renderUI();
  });
  audioEl.addEventListener("ended", () => {
    const rep = REPEAT_MODES[state.repeatIndex].id;
    if (rep === "one") {
      audioEl.currentTime = 0;
      audioEl.play().catch(() => {});
      return;
    }
    if (
      rep === "off" &&
      !state.shuffle &&
      state.trackIndex === TRACKS.length - 1
    ) {
      state.isPlaying = false;
      renderUI();
      return;
    }
    skipTrack(1);
  });

  document.addEventListener("keydown", (e) => {
    if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
    if (e.key === " ") {
      e.preventDefault();
      togglePlayPause();
    } else if (e.key === "ArrowRight") {
      if (e.shiftKey) seekBy(5);
      else skipTrack(1);
    } else if (e.key === "ArrowLeft") {
      if (e.shiftKey) seekBy(-5);
      else skipTrack(-1);
    } else if (e.key === "e" || e.key === "E") $("btnEq").click();
    else if (e.key === "r" || e.key === "R") $("btnRepeat").click();
    else if (e.key === "s" || e.key === "S") $("btnShuffle").click();
  });

  window.mpPlayer = {
    getTracks: () => TRACKS,
    getCurrentTrack: () => TRACKS[state.trackIndex] || null,
    loadTrack,
    openAudioPicker: () => fileInput?.click(),
  };

  loadLibData();
  loadSettings();
  initSeekBar();
  showView("nowPlaying");
  loadPreloadedTracks();
})();
