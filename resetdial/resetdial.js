(() => {
  const STORAGE_KEY = "resetdial-lang";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const pageLangDefault = () => {
    const path = location.pathname.replace(/\/+$/, "") || "/";
    if (path === "/resetdial/en" || path.startsWith("/resetdial/en/")) return "en";
    if (path === "/resetdial" || path.startsWith("/resetdial/")) {
      const query = new URLSearchParams(location.search).get("lang");
      if (query === "en" || query === "ja") return query;
    }
    return document.documentElement.lang === "en" ? "en" : "ja";
  };

  const applySubpageLang = (lang) => {
    const next = lang === "en" ? "en" : "ja";
    document.documentElement.lang = next;
    const title = document.documentElement.getAttribute(next === "en" ? "data-title-en" : "data-title-ja");
    if (title) document.title = title;
    document.querySelectorAll("[data-lang-toggle]").forEach((button) => {
      button.textContent = next === "en" ? "日本語" : "English";
      button.setAttribute("aria-pressed", next === "en" ? "true" : "false");
    });
    document.querySelectorAll("a[data-keep-lang]").forEach((link) => {
      const url = new URL(link.getAttribute("href"), location.href);
      if (url.origin !== location.origin) return;
      url.searchParams.set("lang", next);
      link.setAttribute("href", url.pathname + url.search);
    });
    try { localStorage.setItem(STORAGE_KEY, next); } catch (_) {}
  };

  if (document.querySelector("[data-lang-toggle]")) {
    const query = new URLSearchParams(location.search).get("lang");
    let start = query === "en" || query === "ja" ? query : "";
    if (!start) {
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored === "en" || stored === "ja") start = stored;
      } catch (_) {}
    }
    applySubpageLang(start || pageLangDefault());
    document.querySelectorAll("[data-lang-toggle]").forEach((button) => {
      button.addEventListener("click", () => {
        applySubpageLang(document.documentElement.lang === "en" ? "ja" : "en");
      });
    });
  }

  const detectOs = async () => {
    const ua = navigator.userAgent || "";
    const platform = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || "";
    const iPadOs = platform === "MacIntel" && navigator.maxTouchPoints > 1;
    if (/iPhone|iPad|iPod/i.test(ua) || iPadOs) return { os: "ios", arch: "" };
    if (/Android/i.test(ua)) return { os: "android", arch: "" };
    if (/Linux/i.test(platform) && !/Android/i.test(ua)) return { os: "linux", arch: "" };
    if (/Win/i.test(platform) || /Windows/i.test(ua)) {
      let arch = "";
      try {
        if (navigator.userAgentData && navigator.userAgentData.getHighEntropyValues) {
          const values = await Promise.race([
            navigator.userAgentData.getHighEntropyValues(["architecture"]),
            new Promise((resolve) => setTimeout(() => resolve({}), 300)),
          ]);
          arch = values.architecture === "arm" ? "arm64" : values.architecture === "x86" ? "x64" : "";
        }
      } catch (_) {}
      return { os: "windows", arch };
    }
    if (/Mac/i.test(platform) || /Mac OS X/i.test(ua)) return { os: "mac", arch: "" };
    return { os: "unknown", arch: "" };
  };

  window.isSafeDownloadUrl = (url) => {
    if (!url || typeof url !== "string") return false;
    const trimmed = url.trim();
    if (/^https:\/\/github\.com\/[^/]+\/[^/]+\/releases\/download\//i.test(trimmed)) return true;
    if (!/^https:\/\//i.test(trimmed)) return false;
    if (/github\.com/i.test(trimmed)) return false;
    if (/placeholder|example\.com|coming[-_ ]?soon|\bTODO\b/i.test(trimmed)) return false;
    return true;
  };

  const lookup = (data, path) => path.split(".").reduce((acc, key) => (acc && acc[key] != null ? acc[key] : null), data);

  const lang = () => (document.documentElement.lang === "en" ? "en" : "ja");

  const comingLabel = () => (lang() === "en" ? "Coming soon" : "公開準備中");

  const renderSlot = (node, entry, readyLabel) => {
    if (!node) return;
    node.replaceChildren();
    const ready = entry && entry.status === "available" && window.isSafeDownloadUrl(entry.url);
    if (ready) {
      const link = document.createElement("a");
      link.className = "btn";
      link.href = entry.url;
      link.rel = "noopener noreferrer";
      link.textContent = readyLabel;
      node.append(link);
      return;
    }
    const soon = document.createElement("span");
    soon.className = "soon";
    soon.setAttribute("aria-disabled", "true");
    soon.textContent = comingLabel();
    node.append(soon);
  };

  const copy = {
    ja: {
      mac: { env: "お使いの環境: macOS", action: "Mac 版をダウンロード（無料）", note: "macOS 13 以降。Universal DMG。無料です。" },
      windows: { env: "お使いの環境: Windows", action: "Microsoft Store で入手（無料）", note: "Windows 11。管理者権限は不要です。" },
      ios: { env: "お使いの環境: iPhone", action: "App Store で入手", note: "PC 版は Windows または Mac でこのページを開いて入手してください。" },
      other: { env: "対応環境のご案内", action: "", note: "現在 PC 版は Windows と Mac、モバイル版は iPhone と Apple Watch に対応しています。" },
      fallback: "お使いの環境を下の一覧から選んでください。",
      copy: "このページの URL をコピー",
      copied: "URL をコピーしました",
    },
    en: {
      mac: { env: "Your environment: macOS", action: "Download for Mac (free)", note: "macOS 13 or later. Universal DMG. Free." },
      windows: { env: "Your environment: Windows", action: "Get it from Microsoft Store (free)", note: "Windows 11. No administrator rights required." },
      ios: { env: "Your environment: iPhone", action: "Get it on the App Store", note: "To get the PC app, open this page on Windows or Mac." },
      other: { env: "Supported environments", action: "", note: "The PC app currently supports Windows and Mac. The mobile app supports iPhone and Apple Watch." },
      fallback: "Choose your environment from the list below.",
      copy: "Copy this page URL",
      copied: "URL copied",
    },
  };

  const fillPrimary = (releases, detected) => {
    const box = document.querySelector("[data-primary-os]");
    if (!box) return;
    const t = copy[lang()];
    const os = detected.os;
    box.replaceChildren();
    const env = document.createElement("p");
    const note = document.createElement("p");
    const actions = document.createElement("p");
    if (os === "mac" || os === "windows" || os === "ios") {
      const key = os === "windows" ? "windows" : os;
      env.textContent = t[key].env;
      note.textContent = t[key].note;
      const entry = os === "mac"
        ? lookup(releases, "resetdial.mac.dmg")
        : os === "windows"
          ? lookup(releases, "resetdial.windows.store")
          : lookup(releases, "resetdial.ios.appStore");
      const slot = document.createElement("span");
      renderSlot(slot, entry, t[key].action);
      actions.append(slot);
      if (os === "ios") {
        const copyBtn = document.createElement("button");
        copyBtn.type = "button";
        copyBtn.className = "btn secondary";
        copyBtn.textContent = t.copy;
        copyBtn.addEventListener("click", async () => {
          try {
            await navigator.clipboard.writeText(location.origin + location.pathname);
            copyBtn.textContent = t.copied;
          } catch (_) {}
        });
        actions.append(document.createTextNode(" "));
        actions.append(copyBtn);
      }
    } else {
      env.textContent = t.other.env;
      note.textContent = os === "unknown" ? t.fallback : t.other.note;
    }
    const more = document.createElement("p");
    const moreLink = document.createElement("a");
    moreLink.className = "quiet-link";
    moreLink.href = "#downloads";
    moreLink.textContent = lang() === "en" ? "See every environment" : "すべての環境を見る";
    more.append(moreLink);
    box.append(env, actions, note, more);
  };

  const fillDownloads = (releases) => {
    document.querySelectorAll("[data-release]").forEach((node) => {
      const path = node.getAttribute("data-release");
      const label = node.getAttribute(lang() === "en" ? "data-label-en" : "data-label-ja") || "";
      renderSlot(node, lookup(releases, path), label);
    });
  };

  const markOs = (os) => {
    document.documentElement.dataset.os = os;
    document.querySelectorAll("[data-os-row]").forEach((row) => {
      const targets = (row.getAttribute("data-os-row") || "").split(/\s+/);
      row.classList.toggle("is-match", targets.includes(os));
    });
  };

  const DIAL = {
    cl: {
      badge: "CL",
      name: "Claude Code",
      windowJa: "5時間枠",
      windowEn: "5-hour window",
      dash: "314.03 615.75",
      color: "#2BB673",
      time: "2:14",
      remainJa: "残り 68%",
      remainEn: "68% remaining",
      resetJa: "15:30 リセット",
      resetEn: "Resets 15:30",
      pcsJa: "職場の Windows ＋ 自宅の Mac",
      pcsEn: "Work Windows + home Mac",
      freshJa: "3分前",
      freshEn: "3 min ago",
    },
    cx: {
      badge: "CX",
      name: "Codex",
      windowJa: "5時間枠",
      windowEn: "5-hour window",
      dash: "157.02 615.75",
      color: "#F2A93B",
      time: "1:18",
      remainJa: "残り 34%",
      remainEn: "34% remaining",
      resetJa: "14:34 リセット",
      resetEn: "Resets 14:34",
      pcsJa: "自宅の Mac",
      pcsEn: "Home Mac",
      freshJa: "1分前",
      freshEn: "1 min ago",
    },
    ag: {
      badge: "AG",
      name: "Antigravity",
      windowJa: "日枠",
      windowEn: "Daily window",
      dash: "64.65 615.75",
      color: "#E5484D",
      time: "0:42",
      remainJa: "! 残り 14%",
      remainEn: "! 14% remaining",
      resetJa: "13:58 リセット",
      resetEn: "Resets 13:58",
      pcsJa: "職場の Windows",
      pcsEn: "Work Windows",
      freshJa: "5分前",
      freshEn: "5 min ago",
    },
  };

  const setDial = (key, animate) => {
    const state = DIAL[key];
    const arc = document.querySelector("[data-dial-arc]");
    if (!state || !arc) return;
    const ja = lang() === "ja";
    document.querySelector("[data-dial-badge]").textContent = state.badge;
    document.querySelector("[data-dial-name]").textContent = state.name;
    document.querySelector("[data-dial-window]").textContent = ja ? state.windowJa : state.windowEn;
    document.querySelector("[data-dial-time]").textContent = state.time;
    document.querySelector("[data-dial-remain]").textContent = ja ? state.remainJa : state.remainEn;
    document.querySelector("[data-dial-reset]").textContent = ja ? state.resetJa : state.resetEn;
    document.querySelector("[data-dial-pcs]").textContent = ja ? state.pcsJa : state.pcsEn;
    document.querySelector("[data-dial-fresh]").textContent = ja ? state.freshJa : state.freshEn;
    arc.setAttribute("stroke", state.color);
    if (animate && !reduceMotion) {
      arc.style.transition = "stroke-dasharray 240ms ease-out, stroke 240ms ease-out";
    } else {
      arc.style.transition = "none";
    }
    arc.setAttribute("stroke-dasharray", state.dash);
    document.querySelectorAll("[data-dial-tab]").forEach((tab) => {
      const selected = tab.getAttribute("data-dial-tab") === key;
      tab.setAttribute("aria-selected", selected ? "true" : "false");
      tab.tabIndex = selected ? 0 : -1;
    });
  };

  const arc = document.querySelector("[data-dial-arc]");
  if (arc) {
    if (!reduceMotion) {
      arc.setAttribute("stroke-dasharray", "0 615.75");
      requestAnimationFrame(() => {
        arc.style.transition = "stroke-dasharray 600ms cubic-bezier(0.22, 1, 0.36, 1)";
        arc.setAttribute("stroke-dasharray", "314.03 615.75");
      });
    }
    const tabs = [...document.querySelectorAll("[data-dial-tab]")];
    tabs.forEach((tab) => {
      tab.addEventListener("click", () => setDial(tab.getAttribute("data-dial-tab"), true));
    });
    const tablist = document.querySelector("[role='tablist']");
    if (tablist) {
      tablist.addEventListener("keydown", (event) => {
        const keys = ["ArrowRight", "ArrowLeft", "Home", "End"];
        if (!keys.includes(event.key)) return;
        event.preventDefault();
        const current = tabs.findIndex((tab) => tab.getAttribute("aria-selected") === "true");
        let next = current;
        if (event.key === "ArrowRight") next = (current + 1) % tabs.length;
        if (event.key === "ArrowLeft") next = (current - 1 + tabs.length) % tabs.length;
        if (event.key === "Home") next = 0;
        if (event.key === "End") next = tabs.length - 1;
        tabs[next].focus();
        setDial(tabs[next].getAttribute("data-dial-tab"), true);
      });
    }
  }

  const releasesUrl = document.documentElement.getAttribute("data-releases");
  if (releasesUrl) {
    Promise.all([
      detectOs(),
      fetch(releasesUrl, { credentials: "omit", cache: "no-store" })
        .then((response) => (response.ok ? response.json() : null))
        .catch(() => null),
    ]).then(([detected, releases]) => {
      markOs(detected.os);
      fillDownloads(releases);
      fillPrimary(releases, detected);
    });
  }
})();
