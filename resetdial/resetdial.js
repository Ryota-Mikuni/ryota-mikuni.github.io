(() => {
  const STORAGE_KEY = "resetdial-lang";

  const pageLangDefault = () => {
    const path = location.pathname.replace(/\/+$/, "") || "/";
    if (path === "/resetdial/en" || path.startsWith("/resetdial/en/")) return "en";
    return "ja";
  };

  const readQueryLang = () => {
    const value = new URLSearchParams(location.search).get("lang");
    return value === "en" || value === "ja" ? value : "";
  };

  const applyLang = (lang) => {
    const next = lang === "en" ? "en" : "ja";
    document.documentElement.lang = next;
    document.querySelectorAll("[data-lang-toggle]").forEach((button) => {
      button.setAttribute("aria-pressed", next === "en" ? "true" : "false");
      button.textContent = next === "en" ? "日本語" : "English";
    });
    const title = document.documentElement.getAttribute(next === "en" ? "data-title-en" : "data-title-ja");
    if (title) document.title = title;
    document.querySelectorAll("a[href]").forEach((link) => {
      const href = link.getAttribute("href") || "";
      if (!href || href.startsWith("mailto:") || href.startsWith("http") || href.startsWith("#")) return;
      const url = new URL(href, location.href);
      if (url.origin !== location.origin) return;
      if (!url.pathname.startsWith("/resetdial")) return;
      url.searchParams.set("lang", next);
      link.setAttribute("href", url.pathname + url.search + url.hash);
    });
    try { localStorage.setItem(STORAGE_KEY, next); } catch (_) {}
  };

  const initialLang = () => {
    const query = readQueryLang();
    if (query) return query;
    if (pageLangDefault() === "en") return "en";
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored === "en" || stored === "ja") return stored;
    } catch (_) {}
    return "ja";
  };

  applyLang(initialLang());

  document.querySelectorAll("[data-lang-toggle]").forEach((button) => {
    button.addEventListener("click", () => {
      applyLang(document.documentElement.lang === "en" ? "ja" : "en");
    });
  });

  const detectOs = () => {
    const ua = navigator.userAgent || "";
    const platform = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || "";
    const iPadOs = platform === "MacIntel" && navigator.maxTouchPoints > 1;
    if (/iPhone|iPad|iPod/i.test(ua) || iPadOs) return "ios";
    if (/Android/i.test(ua)) return "android";
    if (/Win/i.test(platform) || /Windows/i.test(ua)) return "windows";
    if (/Mac/i.test(platform) || /Mac OS X/i.test(ua)) return "mac";
    return "unknown";
  };

  const os = detectOs();
  document.documentElement.dataset.os = os;
  document.querySelectorAll("[data-os-card]").forEach((card) => {
    const targets = (card.getAttribute("data-os-card") || "").split(/\s+/);
    if (targets.includes(os) || (os === "android" && targets.includes("ios"))) {
      card.classList.add("is-match");
    }
  });

  const isSafeDownloadUrl = (url) => {
    if (!url || typeof url !== "string") return false;
    const trimmed = url.trim();
    if (!/^https:\/\//i.test(trimmed)) return false;
    if (/github\.com/i.test(trimmed)) return false;
    if (/placeholder|example\.com|coming[-_ ]?soon/i.test(trimmed)) return false;
    return true;
  };

  const lookup = (data, path) => path.split(".").reduce((acc, key) => (acc && acc[key] != null ? acc[key] : null), data);

  const renderCta = (node, entry) => {
    const ready = entry && entry.status === "available" && isSafeDownloadUrl(entry.url);
    const ja = node.getAttribute("data-label-ja") || "ダウンロード";
    const en = node.getAttribute("data-label-en") || "Download";
    node.replaceChildren();
    if (ready) {
      const slot = document.createElement("div");
      slot.className = "release-slot";
      const archJa = node.getAttribute("data-arch-ja");
      const archEn = node.getAttribute("data-arch-en");
      if (archJa || archEn) {
        const arch = document.createElement("span");
        arch.className = "arch-label";
        arch.innerHTML = `<span class="lang-ja">${archJa || ""}</span><span class="lang-en">${archEn || ""}</span>`;
        slot.append(arch);
      }
      const link = document.createElement("a");
      link.className = "btn";
      link.href = entry.url;
      link.rel = "noopener noreferrer";
      const jaSpan = document.createElement("span");
      jaSpan.className = "lang-ja";
      jaSpan.textContent = ja;
      const enSpan = document.createElement("span");
      enSpan.className = "lang-en";
      enSpan.textContent = en;
      link.append(jaSpan, enSpan);
      slot.append(link);
      node.append(slot);
      return;
    }
    const slot = document.createElement("div");
    slot.className = "release-slot";
    const archJa = node.getAttribute("data-arch-ja");
    const archEn = node.getAttribute("data-arch-en");
    if (archJa || archEn) {
      const arch = document.createElement("span");
      arch.className = "arch-label";
      arch.innerHTML = `<span class="lang-ja">${archJa || ""}</span><span class="lang-en">${archEn || ""}</span>`;
      slot.append(arch);
    }
    const badge = document.createElement("span");
    badge.className = "badge";
    badge.innerHTML = '<span class="lang-ja">準備中 / Coming Soon</span><span class="lang-en">Coming Soon</span>';
    const disabled = document.createElement("span");
    disabled.className = "disabled-cta";
    disabled.setAttribute("aria-disabled", "true");
    disabled.innerHTML = '<span class="lang-ja">公開までお待ちください</span><span class="lang-en">Please check back later</span>';
    slot.append(badge, disabled);
    node.append(slot);
  };

  document.querySelectorAll("[data-release]").forEach((node) => renderCta(node, null));

  const releasesUrl = document.documentElement.getAttribute("data-releases") || "../data/releases.json";

  fetch(releasesUrl, { credentials: "omit", cache: "no-store" })
    .then((response) => {
      if (!response.ok) throw new Error("releases unavailable");
      return response.json();
    })
    .then((data) => {
      document.querySelectorAll("[data-release]").forEach((node) => {
        renderCta(node, lookup(data, node.getAttribute("data-release")));
      });
    })
    .catch(() => {
      document.querySelectorAll("[data-release]").forEach((node) => renderCta(node, null));
    });
})();
