(() => {
  const STORAGE_KEY = "resetdial-lang";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const SLOT_PATHS = [
    "resetdial.mac.dmg",
    "resetdial.windows.store",
    "resetdial.windows.nsis.x64",
    "resetdial.windows.nsis.arm64",
    "resetdial.ios.appStore",
  ];

  const header = document.querySelector(".site-header");
  if (header) {
    const syncHeaderOffset = () => {
      document.documentElement.style.setProperty("--header-offset", `${header.offsetHeight}px`);
    };
    syncHeaderOffset();
    if ("ResizeObserver" in window) {
      new ResizeObserver(syncHeaderOffset).observe(header);
    } else {
      window.addEventListener("resize", syncHeaderOffset);
    }
  }

  const lang = () => (document.documentElement.lang === "en" ? "en" : "ja");

  const pageLangDefault = () => {
    const path = location.pathname.replace(/\/+$/, "") || "/";
    if (path === "/resetdial/en" || path.startsWith("/resetdial/en/")) return "en";
    if (path === "/resetdial" || path.startsWith("/resetdial/")) {
      const query = new URLSearchParams(location.search).get("lang");
      if (query === "en" || query === "ja") return query;
    }
    return document.documentElement.lang === "en" ? "en" : "ja";
  };

  const productRoot = (next) => {
    const path = location.pathname;
    if (path.includes("/resetdial/pair")) return next === "en" ? "../en/" : "../";
    if (path.includes("/resetdial/support") || path.includes("/resetdial/privacy")) {
      return next === "en" ? "../en/" : "../";
    }
    return next === "en" ? "en/" : "./";
  };

  const applySubpageLang = (nextLang) => {
    const next = nextLang === "en" ? "en" : "ja";
    document.documentElement.lang = next;
    const title = document.documentElement.getAttribute(next === "en" ? "data-title-en" : "data-title-ja");
    if (title) document.title = title;
    const description = document.documentElement.getAttribute(next === "en" ? "data-desc-en" : "data-desc-ja");
    const meta = document.querySelector('meta[name="description"]');
    if (description && meta) meta.setAttribute("content", description);

    document.querySelectorAll("[data-lang-toggle]").forEach((button) => {
      if (next === "en") {
        button.textContent = "日本語";
        button.setAttribute("lang", "ja");
        button.setAttribute("aria-label", "日本語に切り替える");
      } else {
        button.textContent = "English";
        button.setAttribute("lang", "en");
        button.setAttribute("aria-label", "Switch language to English");
      }
      button.removeAttribute("aria-pressed");
    });

    document.querySelectorAll("a[data-product-link]").forEach((link) => {
      const hash = link.dataset.hash || "";
      link.setAttribute("href", productRoot(next) + hash);
    });

    document.querySelectorAll("a[data-keep-lang]").forEach((link) => {
      const url = new URL(link.getAttribute("href"), location.href);
      if (url.origin !== location.origin) return;
      url.searchParams.set("lang", next);
      link.setAttribute("href", url.pathname + url.search + url.hash);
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
    if (/placeholder|example\.com|coming[-_ ]?soon|\bTODO\b/i.test(trimmed)) return false;
    if (/^https:\/\/github\.com\/[^/]+\/[^/]+\/releases\/download\//i.test(trimmed)) return true;
    if (!/^https:\/\//i.test(trimmed)) return false;
    if (/github\.com/i.test(trimmed)) return false;
    return true;
  };

  const lookup = (data, path) => path.split(".").reduce((acc, key) => (acc && acc[key] != null ? acc[key] : null), data);

  const isAvailable = (entry) => Boolean(entry && entry.status === "available" && window.isSafeDownloadUrl(entry.url));

  const copy = {
    ja: {
      jsStatus: "対応機種と入手方法は下の一覧で確認できます。",
      allSoon: "現在、配布前です。",
      seeDevices: "対応機種を見る",
      seeSetup: "つなぎ方を見る",
      otherDevices: "ほかの機種を見る",
      macReady: "Mac版（macOS 13 以降・無料）",
      macAction: "Mac版をダウンロード",
      winReady: "Windows版（Windows 11・無料）",
      winAction: "Microsoft Store で入手",
      iosReady: "iPhone・Apple Watch 版（無料ダウンロード）",
      iosAction: "App Store で入手",
      copyLink: "PC に送るリンクをコピー",
      copied: "リンクをコピーしました",
      copyFail: "コピーできませんでした。アドレス欄から URL をコピーしてください。",
      iosNote: "PC 版は Windows または Mac でこのリンクを開いて入手してください。",
      macSoon: "Mac版は未配布です。",
      winSoon: "Windows版は未配布です。",
      iosSoon: "iPhone版は未配布です。",
      otherOs: "PC 版は Windows と Mac、手元は iPhone と Apple Watch に対応します。",
      loadFail: "配布状況を読み込めませんでした。ページを再読み込みしてください。",
      reload: "再読み込み",
      bannerSoon: "現在、すべての機種で配布前です。公開後、この一覧から入手できます。",
      bannerFail: "配布状況を確認できません。ページを再読み込みしてください。",
      unpublished: "未配布",
      nsisSoon: "x64・Arm64 とも未配布",
      x64: "x64 をダウンロード",
      arm64: "Arm64 をダウンロード",
    },
    en: {
      jsStatus: "Check supported devices and downloads below.",
      allSoon: "ResetDial isn't available to download yet.",
      seeDevices: "Check supported devices",
      seeSetup: "How pairing works",
      otherDevices: "Downloads for other devices",
      macReady: "For Mac (macOS 13 or later, free)",
      macAction: "Download for Mac",
      winReady: "For Windows (Windows 11, free)",
      winAction: "Get it from Microsoft Store",
      iosReady: "For iPhone and Apple Watch (free download)",
      iosAction: "Get it on the App Store",
      copyLink: "Copy link for your computer",
      copied: "Link copied",
      copyFail: "Couldn't copy the link. Copy it from the address bar.",
      iosNote: "Open this link on your Windows PC or Mac to get the desktop app.",
      macSoon: "Mac download isn't available yet.",
      winSoon: "Windows download isn't available yet.",
      iosSoon: "iPhone app isn't available yet.",
      otherOs: "Install the desktop app on Windows or Mac. Check limits on iPhone or Apple Watch.",
      loadFail: "Couldn't load download links. Reload this page to try again.",
      reload: "Reload page",
      bannerSoon: "ResetDial isn't available to download yet. Download links will appear here once released.",
      bannerFail: "Download status is unavailable. Reload this page to try again.",
      unpublished: "Not yet available",
      nsisSoon: "x64 and Arm64 not yet available",
      x64: "Download x64",
      arm64: "Download Arm64",
    },
  };

  const t = () => copy[lang()];

  const makeLink = (href, className, text) => {
    const link = document.createElement("a");
    link.href = href;
    link.className = className;
    link.textContent = text;
    return link;
  };

  const makeButton = (className, text, onClick) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = className;
    button.textContent = text;
    button.addEventListener("click", onClick);
    return button;
  };

  const setBanner = (kind) => {
    const banner = document.querySelector("[data-release-banner]");
    if (!banner) return;
    if (kind === "soon") {
      banner.hidden = false;
      banner.classList.remove("is-error");
      banner.removeAttribute("role");
      banner.textContent = t().bannerSoon;
      return;
    }
    if (kind === "fail") {
      banner.hidden = false;
      banner.classList.add("is-error");
      banner.setAttribute("role", "status");
      banner.textContent = t().bannerFail;
      return;
    }
    banner.hidden = true;
    banner.textContent = "";
    banner.classList.remove("is-error");
    banner.removeAttribute("role");
  };

  const renderState = (node, text) => {
    node.replaceChildren();
    const state = document.createElement("span");
    state.className = "slot-state";
    state.textContent = text;
    node.append(state);
  };

  const renderDownload = (node, entry, label) => {
    node.replaceChildren();
    const link = document.createElement("a");
    link.className = "btn btn-accent";
    link.href = entry.url;
    link.rel = "noopener noreferrer";
    link.textContent = label;
    node.append(link);
  };

  const fillDownloads = (releases, failed) => {
    document.querySelectorAll("[data-release]").forEach((node) => {
      if (failed) {
        node.replaceChildren();
        return;
      }
      const path = node.getAttribute("data-release");
      const entry = lookup(releases, path);
      const label = node.getAttribute(lang() === "en" ? "data-label-en" : "data-label-ja") || "";
      if (isAvailable(entry)) renderDownload(node, entry, label);
      else renderState(node, t().unpublished);
    });

    const nsis = document.querySelector("[data-nsis-actions]");
    if (!nsis) return;
    if (failed) {
      nsis.replaceChildren();
      return;
    }
    const x64 = lookup(releases, "resetdial.windows.nsis.x64");
    const arm64 = lookup(releases, "resetdial.windows.nsis.arm64");
    const x64Ready = isAvailable(x64);
    const armReady = isAvailable(arm64);
    nsis.replaceChildren();
    if (!x64Ready && !armReady) {
      renderState(nsis, t().nsisSoon);
      return;
    }
    if (x64Ready) {
      const slot = document.createElement("span");
      renderDownload(slot, x64, t().x64);
      nsis.append(slot);
    } else {
      const state = document.createElement("span");
      state.className = "slot-state";
      state.textContent = `x64 ${t().unpublished}`;
      nsis.append(state);
    }
    if (armReady) {
      const slot = document.createElement("span");
      renderDownload(slot, arm64, t().arm64);
      nsis.append(slot);
    } else {
      const state = document.createElement("span");
      state.className = "slot-state";
      state.textContent = `Arm64 ${t().unpublished}`;
      nsis.append(state);
    }
  };

  const slotReady = (releases, path) => isAvailable(lookup(releases, path));

  const anyReady = (releases) => SLOT_PATHS.some((path) => slotReady(releases, path));
  const allReady = (releases) => SLOT_PATHS.every((path) => slotReady(releases, path));

  const osPublished = (releases, os) => {
    if (os === "mac") return slotReady(releases, "resetdial.mac.dmg");
    if (os === "windows") return slotReady(releases, "resetdial.windows.store");
    if (os === "ios") return slotReady(releases, "resetdial.ios.appStore");
    return false;
  };

  const fillPrimary = (releases, detected, failed) => {
    const box = document.querySelector("[data-primary-action]");
    if (!box) return;
    const text = t();
    box.replaceChildren();

    const status = document.createElement("p");
    status.className = "action-status";
    const row = document.createElement("div");
    row.className = "action-row";

    if (failed) {
      status.classList.add("is-error");
      status.setAttribute("role", "status");
      status.textContent = text.loadFail;
      row.append(makeButton("btn btn-secondary", text.reload, () => location.reload()));
      row.append(makeLink("#downloads", "text-link", text.seeDevices));
      box.append(status, row);
      return;
    }

    if (!anyReady(releases)) {
      status.textContent = text.allSoon;
      row.append(makeLink("#downloads", "btn btn-ink", text.seeDevices));
      row.append(makeLink("#setup", "text-link", text.seeSetup));
      box.append(status, row);
      return;
    }

    const os = detected.os;
    if (os === "android" || os === "linux" || os === "unknown") {
      status.textContent = text.otherOs;
      row.append(makeLink("#downloads", "btn btn-ink", text.seeDevices));
      box.append(status, row);
      return;
    }

    if (!osPublished(releases, os)) {
      status.textContent = os === "mac" ? text.macSoon : os === "windows" ? text.winSoon : text.iosSoon;
      row.append(makeLink("#downloads", "btn btn-ink", text.seeDevices));
      box.append(status, row);
      return;
    }

    if (os === "mac") {
      status.textContent = text.macReady;
      const entry = lookup(releases, "resetdial.mac.dmg");
      const link = makeLink(entry.url, "btn btn-accent", text.macAction);
      link.rel = "noopener noreferrer";
      row.append(link);
      row.append(makeLink("#downloads", "text-link", text.otherDevices));
      box.append(status, row);
      return;
    }

    if (os === "windows") {
      status.textContent = text.winReady;
      const entry = lookup(releases, "resetdial.windows.store");
      const link = makeLink(entry.url, "btn btn-accent", text.winAction);
      link.rel = "noopener noreferrer";
      row.append(link);
      row.append(makeLink("#downloads", "text-link", text.otherDevices));
      box.append(status, row);
      return;
    }

    status.textContent = text.iosReady;
    const entry = lookup(releases, "resetdial.ios.appStore");
    const link = makeLink(entry.url, "btn btn-accent", text.iosAction);
    link.rel = "noopener noreferrer";
    row.append(link);
    const feedback = document.createElement("span");
    feedback.className = "copy-feedback";
    feedback.setAttribute("role", "status");
    feedback.setAttribute("aria-live", "polite");
    row.append(makeButton("btn btn-secondary", text.copyLink, async () => {
      try {
        await navigator.clipboard.writeText(location.origin + location.pathname);
        feedback.textContent = text.copied;
      } catch (_) {
        feedback.textContent = text.copyFail;
      }
    }));
    row.append(feedback);
    const note = document.createElement("p");
    note.className = "action-note";
    note.textContent = text.iosNote;
    box.append(status, row, note);
  };

  const markOs = (releases, os, failed) => {
    document.documentElement.dataset.os = os;
    document.querySelectorAll("[data-os-row]").forEach((row) => {
      row.classList.remove("is-match");
      if (failed || !releases) return;
      const targets = (row.getAttribute("data-os-row") || "").split(/\s+/);
      if (!targets.includes(os)) return;
      const paths = (row.getAttribute("data-release-paths") || "").split(/\s+/).filter(Boolean);
      const published = paths.some((path) => slotReady(releases, path));
      if (published) row.classList.add("is-match");
    });
  };

  const DIAL = {
    cl: {
      badge: "CL",
      name: "Claude Code",
      windowJa: "5時間枠",
      windowEn: "5-hour limit",
      dash: "294.81 578.05",
      color: "#2BB673",
      time: "2:14",
      remainJa: "残り 68%",
      remainEn: "68% left",
      resetJa: "次のリセット 15:30",
      resetEn: "Next reset 15:30",
      pcsJa: "職場の Windows、自宅の Mac",
      pcsEn: "Work Windows, home Mac",
      freshJa: "3分前に取得",
      freshEn: "Checked 3 min ago",
      tabJa: "Claude Code 残り 68%",
      tabEn: "Claude Code, 68% left",
      liveJa: "Claude Code、5時間枠の表示例。リセットまで 2時間14分、残り 68%、次のリセット 15時30分。取得元 職場の Windows、自宅の Mac。3分前に取得。",
      liveEn: "Claude Code, 5-hour limit demo. Resets in 2 hours 14 minutes, 68% left, next reset 15:30. Sources: work Windows, home Mac. Checked 3 minutes ago.",
    },
    cx: {
      badge: "CX",
      name: "Codex",
      windowJa: "5時間枠",
      windowEn: "5-hour limit",
      dash: "147.40 578.05",
      color: "#F2A93B",
      time: "1:18",
      remainJa: "残り 34%",
      remainEn: "34% left",
      resetJa: "次のリセット 14:34",
      resetEn: "Next reset 14:34",
      pcsJa: "自宅の Mac",
      pcsEn: "Home Mac",
      freshJa: "1分前に取得",
      freshEn: "Checked 1 min ago",
      tabJa: "Codex 残り 34%",
      tabEn: "Codex, 34% left",
      liveJa: "Codex、5時間枠の表示例。リセットまで 1時間18分、残り 34%、次のリセット 14時34分。取得元 自宅の Mac。1分前に取得。",
      liveEn: "Codex, 5-hour limit demo. Resets in 1 hour 18 minutes, 34% left, next reset 14:34. Source: home Mac. Checked 1 minute ago.",
    },
    ag: {
      badge: "AG",
      name: "Antigravity",
      windowJa: "利用枠",
      windowEn: "Usage limit",
      dash: "60.70 578.05",
      color: "#F05252",
      time: "0:42",
      remainJa: "! 残り 14%（わずか）",
      remainEn: "! 14% left (low)",
      resetJa: "次のリセット 13:58",
      resetEn: "Next reset 13:58",
      pcsJa: "自宅の Mac",
      pcsEn: "Home Mac",
      freshJa: "5分前に取得",
      freshEn: "Checked 5 min ago",
      tabJa: "Antigravity 残り 14%（残りわずか）",
      tabEn: "Antigravity, 14% left, low",
      liveJa: "Antigravity、利用枠の表示例。リセットまで 42分、残り 14%、残りわずか、次のリセット 13時58分。取得元 自宅の Mac。5分前に取得。",
      liveEn: "Antigravity, usage limit demo. Resets in 42 minutes, 14% left, low, next reset 13:58. Source: home Mac. Checked 5 minutes ago.",
    },
  };

  const setText = (selector, value) => {
    const node = document.querySelector(selector);
    if (node) node.textContent = value;
  };

  const setDial = (key, animate, announce) => {
    const state = DIAL[key];
    const arc = document.querySelector("[data-dial-arc]");
    if (!state || !arc) return;
    const ja = lang() === "ja";
    setText("[data-dial-badge]", state.badge);
    setText("[data-dial-name]", state.name);
    setText("[data-dial-window]", ja ? state.windowJa : state.windowEn);
    setText("[data-dial-time]", state.time);
    setText("[data-dial-remain]", ja ? state.remainJa : state.remainEn);
    setText("[data-dial-reset]", ja ? state.resetJa : state.resetEn);
    setText("[data-dial-pcs]", ja ? state.pcsJa : state.pcsEn);
    setText("[data-dial-fresh]", ja ? state.freshJa : state.freshEn);
    arc.setAttribute("stroke", state.color);
    if (animate && !reduceMotion) {
      arc.style.transition = "stroke-dasharray 200ms ease-out, stroke 200ms ease-out";
    } else {
      arc.style.transition = "none";
    }
    arc.setAttribute("stroke-dasharray", state.dash);
    const panel = document.getElementById("dial-panel");
    if (panel) panel.setAttribute("aria-labelledby", `dial-tab-${key}`);
    document.querySelectorAll("[data-dial-tab]").forEach((tab) => {
      const selected = tab.getAttribute("data-dial-tab") === key;
      tab.setAttribute("aria-selected", selected ? "true" : "false");
      tab.tabIndex = selected ? 0 : -1;
      tab.setAttribute("aria-label", ja ? DIAL[tab.getAttribute("data-dial-tab")].tabJa : DIAL[tab.getAttribute("data-dial-tab")].tabEn);
    });
    const live = document.querySelector("[data-dial-live]");
    if (live) live.textContent = announce ? (ja ? state.liveJa : state.liveEn) : "";
  };

  const tabsRoot = document.querySelector("[data-dial-tabs]");
  const arc = document.querySelector("[data-dial-arc]");
  if (tabsRoot && arc) {
    const tabs = [...tabsRoot.querySelectorAll("[data-dial-tab]")];
    tabs.forEach((tab) => {
      tab.disabled = false;
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-controls", "dial-panel");
      tab.id = `dial-tab-${tab.getAttribute("data-dial-tab")}`;
    });
    tabsRoot.setAttribute("role", "tablist");
    tabsRoot.setAttribute("aria-label", lang() === "en" ? "Sample dials" : "表示例の切替");
    const panel = document.getElementById("dial-panel");
    if (panel) {
      panel.setAttribute("role", "tabpanel");
      panel.setAttribute("aria-labelledby", "dial-tab-cl");
    }
    setDial("cl", false, false);
    if (!reduceMotion) {
      arc.style.transition = "none";
      arc.setAttribute("stroke-dasharray", "0 578.05");
      requestAnimationFrame(() => {
        arc.style.transition = "stroke-dasharray 480ms cubic-bezier(0.22, 1, 0.36, 1)";
        arc.setAttribute("stroke-dasharray", "294.81 578.05");
      });
    }
    tabs.forEach((tab) => {
      tab.addEventListener("click", () => setDial(tab.getAttribute("data-dial-tab"), true, true));
    });
    tabsRoot.addEventListener("keydown", (event) => {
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
      setDial(tabs[next].getAttribute("data-dial-tab"), true, true);
    });
  }

  const releasesUrl = document.documentElement.getAttribute("data-releases");
  if (releasesUrl && document.querySelector("[data-primary-action]")) {
    Promise.all([
      detectOs(),
      fetch(releasesUrl, { credentials: "omit", cache: "no-store" })
        .then(async (response) => {
          if (!response.ok) return { failed: true, data: null };
          try {
            const data = await response.json();
            if (!data || !data.resetdial) return { failed: true, data: null };
            return { failed: false, data };
          } catch (_) {
            return { failed: true, data: null };
          }
        })
        .catch(() => ({ failed: true, data: null })),
    ]).then(([detected, result]) => {
      const failed = result.failed;
      const releases = result.data;
      markOs(releases, detected.os, failed);
      fillDownloads(releases, failed);
      fillPrimary(releases, detected, failed);
      if (failed) setBanner("fail");
      else if (!anyReady(releases)) setBanner("soon");
      else setBanner("hide");
    });
  }
})();
