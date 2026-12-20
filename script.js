const root = document.documentElement;
const themeToggle = document.querySelector(".theme-toggle");
const menuToggle = document.querySelector(".menu-toggle");
const soundToggle = document.querySelector(".sound-toggle");
const ambientAudio = document.querySelector("#ambient-audio");
const mobileNav = document.querySelector("#mobile-nav");
const buddy = document.querySelector("#portfolio-buddy");
const buddyCharacter = buddy?.querySelector(".buddy__character");
const buddyBubble = buddy?.querySelector(".buddy__bubble");
const buddyCopy = buddy?.querySelector(".buddy__copy");
const buddyDismiss = buddy?.querySelector(".buddy__dismiss");
const buddyTag = buddy?.querySelector("#buddy-tag");
const year = document.querySelector("#year");
const creativeEntry = document.querySelector("#creative-entry");
const portfolioShell = document.querySelector("#portfolio-shell");
const mainContent = document.querySelector("#main");
const navLinks = [...document.querySelectorAll(".desktop-nav a, .mobile-nav a")];
const railLinks = [...document.querySelectorAll("#section-rail a")];
const readingProgressBar = document.querySelector("#reading-progress-bar");
const toastEl = document.querySelector("#toast");
const caseDrawer = document.querySelector("#case-drawer");
const resumeModal = document.querySelector("#resume-modal");
const resumeViewer = document.querySelector("#resume-viewer");
const resumePagesEl = document.querySelector("#resume-pages");
const resumeStatusEl = document.querySelector("#resume-status");
const resumeMetaEl = document.querySelector("#resume-meta");
const resumeZoomValEl = document.querySelector("#resume-zoom-val");
const resumeZoomInBtn = document.querySelector("#resume-zoom-in");
const resumeZoomOutBtn = document.querySelector("#resume-zoom-out");
const resumeDownloadLinks = [...document.querySelectorAll("[data-resume-download]")];
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const ALLOWED_SECTIONS = new Set(["portfolio", "top", "about", "skills", "projects", "experience", "education", "contact"]);
const ENTRY_FRAME_SRC = creativeEntry?.dataset.frameSrc || "./assets/the-boring-blog/standalone-hero/index.html";
const STATIC_RESUME_FALLBACK = {
  found: true,
  filename: "Jebas-Agnel-Resume.pdf",
  folder: "New Resume Box",
  url: "./New%20Resume%20Box/Jebas-Agnel-Resume.pdf",
  downloadUrl: "./New%20Resume%20Box/Jebas-Agnel-Resume.pdf",
  updatedAt: "",
};

let creativeEntryFrame = creativeEntry?.querySelector("iframe") || null;

const getTargetOrigin = () => (window.location.origin === "null" ? "*" : window.location.origin);

const applyPortfolioTheme = (isDark) => {
  root.dataset.theme = isDark ? "dark" : "light";
  themeToggle?.setAttribute("aria-label", isDark ? "Switch to light theme" : "Switch to dark theme");
};

const savedTheme = localStorage.getItem("portfolio-theme");
if (savedTheme === "night") {
  applyPortfolioTheme(true);
}

window.addEventListener("storage", (event) => {
  if (event.key !== "portfolio-theme") {
    return;
  }
  applyPortfolioTheme(event.newValue === "night");
});

let postAudioStateHandler;
let toggleAmbientAudioHandler;
let toastTimer;

const showToast = (message) => {
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.hidden = false;
  toastEl.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toastEl.classList.remove("is-visible");
    window.setTimeout(() => {
      if (!toastEl.classList.contains("is-visible")) {
        toastEl.hidden = true;
      }
    }, 240);
  }, 2400);
};

const dismissCreativeEntry = () => {
  if (!creativeEntry || creativeEntry.hidden || creativeEntry.classList.contains("creative-entry--leaving")) {
    portfolioShell?.removeAttribute("inert");
    document.body.classList.remove("entry-active");
    return false;
  }

  document.body.classList.remove("entry-active");
  portfolioShell?.removeAttribute("inert");
  portfolioShell?.classList.add("portfolio-shell--entering");
  creativeEntry.classList.add("creative-entry--leaving");
  window.setTimeout(() => {
    portfolioShell?.classList.remove("portfolio-shell--entering");
    creativeEntry.hidden = true;
    creativeEntry.classList.remove("creative-entry--leaving");
    // Unmount WebGL iframe while reading so scrolling stays silky smooth
    const activeFrame = creativeEntry.querySelector("iframe");
    if (activeFrame) {
      activeFrame.remove();
      creativeEntryFrame = null;
    }
  }, 680);
  return true;
};

const replayMeadowIntro = () => {
  if (!creativeEntry) return;
  closeAllOverlays();
  if (!creativeEntry.querySelector("iframe")) {
    const iframe = document.createElement("iframe");
    iframe.src = ENTRY_FRAME_SRC;
    iframe.title = "Interactive animated introduction to Jebas Agnel’s portfolio";
    iframe.setAttribute("allow", "autoplay");
    iframe.addEventListener("load", () => postAudioStateHandler?.());
    creativeEntry.appendChild(iframe);
    creativeEntryFrame = iframe;
  }
  creativeEntry.hidden = false;
  creativeEntry.classList.remove("creative-entry--leaving");
  void creativeEntry.offsetWidth;
  document.body.classList.add("entry-active");
  portfolioShell?.setAttribute("inert", "");
  mobileNav.hidden = true;
  menuToggle?.setAttribute("aria-expanded", "false");
  menuToggle?.setAttribute("aria-label", "Open navigation");
};

document.querySelectorAll("[data-replay-intro]").forEach((btn) => {
  btn.addEventListener("click", replayMeadowIntro);
});

const scrollToSection = (sectionId, smooth = true) => {
  if (!sectionId || sectionId === "portfolio" || sectionId === "top") {
    window.scrollTo({ top: 0, behavior: smooth && !prefersReducedMotion ? "smooth" : "auto" });
    return;
  }
  const target = document.getElementById(sectionId);
  if (target) {
    target.scrollIntoView({ behavior: smooth && !prefersReducedMotion ? "smooth" : "auto", block: "start" });
  }
};

const enterPortfolio = (requestedSection = "portfolio", { updateHash = true, focusMain = true } = {}) => {
  const cleanSection = String(requestedSection || "portfolio").replace(/^#/, "");
  const safeSection = ALLOWED_SECTIONS.has(cleanSection) ? cleanSection : "portfolio";
  const wasEntryVisible = dismissCreativeEntry();

  if (updateHash) {
    try {
      const nextHash = `#${safeSection}`;
      if (window.location.hash !== nextHash) {
        window.history.replaceState(null, "", nextHash);
      }
    } catch {
      // Ignore history restrictions inside sandboxed preview frames
    }
  }

  if (wasEntryVisible) {
    window.setTimeout(() => scrollToSection(safeSection, safeSection !== "portfolio"), 140);
  } else {
    scrollToSection(safeSection, true);
  }

  if (focusMain && mainContent) {
    window.setTimeout(() => mainContent.focus({ preventScroll: true }), 180);
  }
};

// Top-level message listener (always active regardless of audio availability)
window.addEventListener("message", (event) => {
  if (event.source !== creativeEntryFrame?.contentWindow) {
    return;
  }
  if (event.origin !== window.location.origin && event.origin !== "null") {
    return;
  }

  const type = event.data?.type;
  if (type === "portfolio-enter") {
    enterPortfolio(event.data?.section || "portfolio");
    try {
      event.source?.postMessage({ type: "portfolio-entered" }, getTargetOrigin());
    } catch {
      // Ignore if frame is unloading
    }
  } else if (type === "portfolio-theme-change") {
    const isDark = event.data?.theme === "night";
    applyPortfolioTheme(isDark);
    localStorage.setItem("portfolio-theme", isDark ? "night" : "day");
  } else if (type === "portfolio-audio-toggle") {
    toggleAmbientAudioHandler?.();
  } else if (type === "portfolio-audio-state-request") {
    postAudioStateHandler?.();
  }
});

if (window.location.hash) {
  const initialSection = window.location.hash.slice(1);
  dismissCreativeEntry();
  if (initialSection && initialSection !== "portfolio" && initialSection !== "top") {
    window.setTimeout(() => scrollToSection(initialSection, false), 80);
  }
}

window.addEventListener("hashchange", () => {
  const section = window.location.hash.slice(1) || "portfolio";
  enterPortfolio(section, { updateHash: false, focusMain: false });
});

if (year) {
  year.textContent = new Date().getFullYear();
}

themeToggle?.addEventListener("click", () => {
  const isDark = root.dataset.theme !== "dark";
  applyPortfolioTheme(isDark);
  localStorage.setItem("portfolio-theme", isDark ? "night" : "day");
  if (creativeEntryFrame?.contentWindow) {
    creativeEntryFrame.contentWindow.postMessage(
      { type: "portfolio-theme-change", theme: isDark ? "night" : "day" },
      getTargetOrigin()
    );
  }
});

if (soundToggle) {
  // Subtle, refined, adult-editorial Web Audio ambient soundscape
  // (warm low-pass major-9th felt pad chords + gentle whisper-quiet air — never intrusive)
  const CHORD_VOICINGS = [
    [174.61, 220.0, 261.63, 329.63, 392.0], // Fmaj9
    [164.81, 196.0, 246.94, 293.66, 392.0], // Em7(add9)
    [146.83, 220.0, 261.63, 329.63, 349.23], // Dm9
    [130.81, 196.0, 246.94, 293.66, 329.63], // Cmaj9
  ];

  let audioCtx = null;
  let masterGain = null;
  let padTimer = null;
  let chordStep = 0;
  let isPlaying = false;
  let isMuted = false;

  const TARGET_LEVEL = 0.095; // Deliberately quiet, blends smoothly in background

  const postAudioState = () => {
    if (!creativeEntryFrame?.contentWindow) return;
    creativeEntryFrame.contentWindow.postMessage({
      type: "portfolio-audio-state",
      playing: isPlaying,
      muted: isMuted,
      blocked: soundToggle.classList.contains("sound-toggle--blocked"),
    }, getTargetOrigin());
  };

  const updateSoundToggle = () => {
    const isAudible = isPlaying && !isMuted;
    const label = !isPlaying
      ? "Play ambient soundscape"
      : isAudible
        ? "Mute ambient soundscape"
        : "Unmute ambient soundscape";
    const title = !isPlaying && soundToggle.classList.contains("sound-toggle--blocked")
      ? "Tap to start subtle ambient music"
      : label;

    soundToggle.setAttribute("aria-label", label);
    soundToggle.setAttribute("title", title);
    soundToggle.setAttribute("aria-pressed", String(isAudible));
    postAudioState();
  };

  const schedulePadChord = () => {
    if (!audioCtx || !masterGain || audioCtx.state !== "running") return;
    const now = audioCtx.currentTime;
    const notes = CHORD_VOICINGS[chordStep % CHORD_VOICINGS.length];
    chordStep += 1;

    notes.forEach((freq, idx) => {
      const osc = audioCtx.createOscillator();
      const filter = audioCtx.createBiquadFilter();
      const voiceGain = audioCtx.createGain();

      // Blend warm sine fundamentals with subtle soft triangle shimmer
      osc.type = idx === notes.length - 1 ? "triangle" : "sine";
      osc.frequency.setValueAtTime(freq, now);
      osc.detune.setValueAtTime((idx % 2 === 0 ? -3.5 : 3.5), now);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(idx < 2 ? 420 : 680, now);
      filter.Q.setValueAtTime(0.6, now);

      const peak = idx === 0 ? 0.28 : (idx === notes.length - 1 ? 0.09 : 0.16);
      voiceGain.gain.setValueAtTime(0.0001, now);
      voiceGain.gain.linearRampToValueAtTime(peak, now + 3.2 + idx * 0.18);
      voiceGain.gain.exponentialRampToValueAtTime(0.0001, now + 11.4);

      osc.connect(filter);
      filter.connect(voiceGain);
      voiceGain.connect(masterGain);

      osc.start(now + idx * 0.08);
      osc.stop(now + 11.8);
    });
  };

  const startAmbientAir = () => {
    if (!audioCtx || !masterGain) return;
    const sampleRate = audioCtx.sampleRate;
    const length = sampleRate * 4;
    const buffer = audioCtx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      // Soft pink/brown noise curve for natural warm air
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 1.9;
    }

    const noise = audioCtx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const airFilter = audioCtx.createBiquadFilter();
    airFilter.type = "bandpass";
    airFilter.frequency.setValueAtTime(420, audioCtx.currentTime);
    airFilter.Q.setValueAtTime(0.7, audioCtx.currentTime);

    const airGain = audioCtx.createGain();
    airGain.gain.setValueAtTime(0.045, audioCtx.currentTime);

    noise.connect(airFilter);
    airFilter.connect(airGain);
    airGain.connect(masterGain);
    noise.start();
  };

  const ensureAudioEngine = () => {
    const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextCtor) return false;
    if (!audioCtx) {
      audioCtx = new AudioContextCtor();
      masterGain = audioCtx.createGain();
      masterGain.gain.setValueAtTime(0.0001, audioCtx.currentTime);
      masterGain.connect(audioCtx.destination);
      startAmbientAir();
    }
    return true;
  };

  const startAmbient = async () => {
    if (!ensureAudioEngine()) return;
    try {
      await audioCtx.resume();
      if (audioCtx.state !== "running") {
        throw new Error("Autoplay suspended");
      }
      isPlaying = true;
      isMuted = false;
      soundToggle.classList.remove("sound-toggle--blocked");
      masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
      masterGain.gain.setTargetAtTime(TARGET_LEVEL, audioCtx.currentTime, 1.2);
      if (!padTimer) {
        schedulePadChord();
        padTimer = window.setInterval(schedulePadChord, 8600);
      }
      updateSoundToggle();
    } catch {
      isPlaying = false;
      soundToggle.classList.add("sound-toggle--blocked");
      updateSoundToggle();
    }
  };

  const toggleAmbientAudio = () => {
    if (!isPlaying || audioCtx?.state !== "running") {
      startAmbient();
      return;
    }

    isMuted = !isMuted;
    const target = isMuted ? 0.0001 : TARGET_LEVEL;
    masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
    masterGain.gain.setTargetAtTime(target, audioCtx.currentTime, isMuted ? 0.25 : 0.85);
    updateSoundToggle();
  };

  postAudioStateHandler = postAudioState;
  toggleAmbientAudioHandler = toggleAmbientAudio;

  soundToggle.addEventListener("click", toggleAmbientAudio);
  creativeEntryFrame?.addEventListener("load", postAudioState);

  // Attempt gentle autoplay; if browser blocks, start smoothly on first interaction
  startAmbient();
  const unlockOnce = () => {
    if (!isPlaying) {
      startAmbient();
    }
  };
  document.addEventListener("pointerdown", unlockOnce, { once: true });
}

menuToggle?.addEventListener("click", () => {
  const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!isExpanded));
  menuToggle.setAttribute("aria-label", isExpanded ? "Open navigation" : "Close navigation");
  mobileNav.hidden = isExpanded;
});

mobileNav?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    mobileNav.hidden = true;
    menuToggle?.setAttribute("aria-expanded", "false");
    menuToggle?.setAttribute("aria-label", "Open navigation");
  });
});

// One-click email copy with fallback
const copyText = async (text) => {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return true;
  }
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  const ok = document.execCommand("copy");
  textarea.remove();
  return ok;
};

document.querySelectorAll("[data-copy-email]").forEach((button) => {
  button.addEventListener("click", async () => {
    const email = button.getAttribute("data-copy-email") || "jebasagnel02@gmail.com";
    try {
      await copyText(email);
      showToast(`Email copied — ${email}`);
      button.classList.add("is-copied");
      window.setTimeout(() => button.classList.remove("is-copied"), 1800);
    } catch {
      showToast(`Email: ${email}`);
    }
  });
});

// Interactive hoverable charts inside Case Study visuals
document.querySelectorAll("[data-chart-panel]").forEach((panel) => {
  const tooltip = panel.querySelector(".visual-tooltip");
  if (!tooltip) return;
  const defaultTip = tooltip.textContent;
  const items = [...panel.querySelectorAll("[data-tip]")];

  const showTip = (el) => {
    tooltip.textContent = el.getAttribute("data-tip") || defaultTip;
    tooltip.classList.add("is-active");
    if (el.classList.contains("flow-btn")) {
      panel.querySelectorAll(".flow-btn").forEach((btn) => btn.classList.toggle("is-selected", btn === el));
    }
  };

  items.forEach((el) => {
    el.addEventListener("mouseenter", () => showTip(el));
    el.addEventListener("focus", () => showTip(el));
    el.addEventListener("click", () => showTip(el));
  });

  panel.addEventListener("mouseleave", () => {
    const selectedFlow = panel.querySelector(".flow-btn.is-selected");
    tooltip.textContent = selectedFlow?.getAttribute("data-tip") || defaultTip;
    tooltip.classList.remove("is-active");
  });
});

// Case Study Detail Drawer & Résumé Preview Modal
const CASE_STUDIES = [
  {
    kicker: "CASE STUDY 01 · MARKET INTELLIGENCE",
    title: "US Job Market Analysis & Workforce Insights",
    pitch: "End-to-end SQL and Power BI analysis turning 787,686 real-world job postings into clear hiring and compensation insight.",
    question: "Which roles, locations, employer benefits, and technical skills drive demand across the modern analytics job market?",
    steps: [
      { label: "01 · STRUCTURE", text: "Modeled jobs, companies, benefits, and skills across four linked MySQL tables." },
      { label: "02 · ANALYZE", text: "Queried salary benchmarks, role volume, and skill demand via CTEs & window functions." },
      { label: "03 · DELIVER", text: "Published an interactive Power BI dashboard with dynamic role & location filters." },
    ],
    highlights: [
      "Normalized 787,686 raw job records into four clean, queryable relational tables.",
      "Paired SQL analytics with Python visualizations to uncover compensation and benefit trends.",
      "Enabled self-serve exploration for roles, locations, salary bands, and core skill demand.",
    ],
    tags: ["SQL", "MySQL", "Power BI", "Python", "CTEs", "Window functions"],
    github: "https://github.com/jebasagnel/data-jobs-analytics",
  },
  {
    kicker: "CASE STUDY 02 · SALES BI & ENTERPRISE ANALYTICS",
    title: "AtliQon BI 360 Sales Performance & BI",
    pitch: "Structured enterprise sales intelligence designed around clean Bronze, Silver, and Gold business layers.",
    question: "How can business leaders track historical sales performance reliably without dimension changes breaking past KPIs?",
    steps: [
      { label: "01 · INGEST", text: "Consolidated raw sales feeds from AWS S3 into the Bronze audit layer." },
      { label: "02 · GOVERN", text: "Cleaned Silver records with incremental Delta MERGE & SCD Type 2 history." },
      { label: "03 · SERVE", text: "Exposed Gold star schemas to Databricks AI/BI dashboards & Genie Q&A." },
    ],
    highlights: [
      "Organized enterprise sales reporting on Medallion Architecture for trustworthy KPI definitions.",
      "Delivered interactive Databricks AI/BI dashboards and conversational Genie views for stakeholders.",
      "Preserved accurate historical trend comparisons through SCD Type 2 dimensional tracking.",
    ],
    tags: ["Databricks AI/BI", "Star schema", "SQL", "SCD Type 2", "PySpark", "AWS S3"],
    github: "https://github.com/jebasagnel/AtliQon-BI-360-Sales-Analytics",
  },
  {
    kicker: "CASE STUDY 03 · BUSINESS INTELLIGENCE & LOGISTICS",
    title: "Brazilian E-Commerce BI & Delivery Experience",
    pitch: "Executive, product, and fulfillment analytics built around the Olist marketplace dataset.",
    question: "Where do customer orders grow fastest, and how do shipping timelines shape delivery experience across Brazilian states?",
    steps: [
      { label: "01 · STAGE", text: "Loaded 99,441 orders and 112,650 items into MySQL raw & staging views." },
      { label: "02 · MODEL", text: "Built a documented Power BI semantic model clarifying order vs. item grain." },
      { label: "03 · REPORT", text: "Created Executive, Sales & Product, and Delivery & Experience pages." },
    ],
    highlights: [
      "Separated order-grain and item-grain KPIs explicitly to prevent double-counting in executive views.",
      "Enabled cross-state comparisons spanning SP, RJ, MG, BA, PR, RS, SC, GO, PE, and CE.",
      "Documented data-quality assumptions alongside dashboards so stakeholders trust every metric.",
    ],
    tags: ["Power BI", "DAX", "Power Query", "KPI modeling", "MySQL"],
    github: "https://github.com/jebasagnel/E-Commerce-BI",
  },
  {
    kicker: "CASE STUDY 04 · OPERATIONAL ANALYTICS",
    title: "Chicago CTA Transit Demand & Recovery",
    pitch: "Twenty-five years of urban mobility demand analysis across 1.3M+ daily station ridership records.",
    question: "How did commuter habits evolve across weekdays and weekends before, during, and after the 2020 ridership disruption?",
    steps: [
      { label: "01 · PREPARE", text: "Cleaned 1.3M+ daily records and engineered calendar, day-type & direction features." },
      { label: "02 · COMPARE", text: "Evaluated seasonality, station rankings, and weekday vs. weekend splits." },
      { label: "03 · STORYTELL", text: "Quantified the 2020 shock and multi-year recovery trajectory visually." },
    ],
    highlights: [
      "Turned decades of daily operational logs into clear historical demand benchmarks.",
      "Highlighted sharp structural differences between weekday commuter and weekend leisure traffic.",
      "Communicated the 2020 disruption and rebound curve cleanly for non-technical readers.",
    ],
    tags: ["Python", "Pandas", "NumPy", "Matplotlib", "Seaborn", "Trend analysis"],
    github: "https://github.com/jebasagnel/chicago-cta-ridership-analysis",
  },
];

let activeCaseIndex = 0;
let lastFocusedTrigger = null;

const syncBodyLock = () => {
  const hasOverlay = (caseDrawer && !caseDrawer.hidden) || (resumeModal && !resumeModal.hidden);
  document.body.classList.toggle("overlay-open", Boolean(hasOverlay));
};

const closeAllOverlays = () => {
  if (caseDrawer && !caseDrawer.hidden) {
    caseDrawer.hidden = true;
  }
  if (resumeModal && !resumeModal.hidden) {
    resumeModal.hidden = true;
  }
  syncBodyLock();
  if (lastFocusedTrigger?.focus) {
    lastFocusedTrigger.focus({ preventScroll: true });
    lastFocusedTrigger = null;
  }
};

const renderCaseDrawer = (index) => {
  if (!caseDrawer) return;
  activeCaseIndex = (index + CASE_STUDIES.length) % CASE_STUDIES.length;
  const item = CASE_STUDIES[activeCaseIndex];
  caseDrawer.querySelector("#drawer-kicker").textContent = item.kicker;
  caseDrawer.querySelector("#drawer-title").textContent = item.title;
  caseDrawer.querySelector("#drawer-pitch").textContent = item.pitch;
  caseDrawer.querySelector("#drawer-question").textContent = item.question;
  caseDrawer.querySelector("#drawer-github").href = item.github;

  const stepsWrap = caseDrawer.querySelector("#drawer-steps");
  stepsWrap.innerHTML = "";
  item.steps.forEach((step) => {
    const card = document.createElement("div");
    card.className = "drawer__step";
    const strong = document.createElement("strong");
    strong.textContent = step.label;
    const p = document.createElement("p");
    p.textContent = step.text;
    card.append(strong, p);
    stepsWrap.appendChild(card);
  });

  const highlightsWrap = caseDrawer.querySelector("#drawer-highlights");
  highlightsWrap.innerHTML = "";
  item.highlights.forEach((text) => {
    const li = document.createElement("li");
    li.textContent = text;
    highlightsWrap.appendChild(li);
  });

  const tagsWrap = caseDrawer.querySelector("#drawer-tags");
  tagsWrap.innerHTML = "";
  item.tags.forEach((tag) => {
    const span = document.createElement("span");
    span.textContent = tag;
    tagsWrap.appendChild(span);
  });
};

document.querySelectorAll("[data-open-case]").forEach((btn) => {
  btn.addEventListener("click", () => {
    lastFocusedTrigger = btn;
    renderCaseDrawer(parseInt(btn.getAttribute("data-open-case") || "0", 10));
    caseDrawer.hidden = false;
    syncBodyLock();
    caseDrawer.querySelector("[data-close-overlay].icon-close")?.focus();
  });
});

document.querySelector("#drawer-prev")?.addEventListener("click", () => renderCaseDrawer(activeCaseIndex - 1));
document.querySelector("#drawer-next")?.addEventListener("click", () => renderCaseDrawer(activeCaseIndex + 1));

let pdfjsLibPromise = null;
let loadedPdfDoc = null;
let loadedPdfUrl = "";
let lastResolvedResume = null;
let resumeZoom = 1;
let renderGeneration = 0;

const RESUME_FOLDERS = ["New Resume Box", "resume"];

const getPdfJs = async () => {
  if (!pdfjsLibPromise) {
    pdfjsLibPromise = (async () => {
      try {
        const lib = await import("./assets/vendor/pdfjs/pdf.min.mjs");
        lib.GlobalWorkerOptions.workerSrc = "./assets/vendor/pdfjs/pdf.worker.min.mjs";
        return lib;
      } catch {
        const lib = await import("/vendor/pdfjs/pdf.min.mjs");
        lib.GlobalWorkerOptions.workerSrc = "/vendor/pdfjs/pdf.worker.min.mjs";
        return lib;
      }
    })();
  }
  return pdfjsLibPromise;
};

const syncResumeDownloadLinks = (info) => {
  if (!info?.url && !info?.downloadUrl) return;
  resumeDownloadLinks.forEach((link) => {
    link.href = info.downloadUrl || info.url;
    link.setAttribute("download", info.filename || "Jebas-Agnel-Resume.pdf");
  });
};

const getGitHubRepoTarget = () => {
  const host = window.location.hostname || "";
  if (/\.github\.io$/i.test(host)) {
    const owner = host.replace(/\.github\.io$/i, "");
    const parts = window.location.pathname.split("/").filter(Boolean);
    const repo = parts.length && !parts[0].includes(".") ? parts[0] : `${owner}.github.io`;
    return { owner, repo };
  }
  return { owner: "jebasagnel", repo: "jebasagnel.github.io" };
};

const probeStaticResume = async () => {
  const candidates = [
    { folder: "New Resume Box", filename: "Jebas-Agnel-Resume.pdf" },
    { folder: "resume", filename: "Jebas-Agnel-Resume.pdf" },
  ];
  for (const item of candidates) {
    const url = `./${encodeURIComponent(item.folder)}/${encodeURIComponent(item.filename)}`;
    try {
      const res = await fetch(`${url}?t=${Date.now()}`, { method: "HEAD", cache: "no-store" });
      if (res.ok) {
        return {
          found: true,
          filename: item.filename,
          folder: item.folder,
          url,
          downloadUrl: url,
          updatedAt: res.headers.get("last-modified") || "",
        };
      }
    } catch {
      // Try next static candidate
    }
  }
  return null;
};

const fetchResumeFromGitHub = async () => {
  const { owner, repo } = getGitHubRepoTarget();
  const isGitHubPages = /\.github\.io$/i.test(window.location.hostname || "");
  let sawValidFolderResponse = false;

  for (const folder of RESUME_FOLDERS) {
    const apiUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodeURIComponent(folder)}?t=${Date.now()}`;
    const res = await fetch(apiUrl, {
      cache: "no-store",
      headers: { Accept: "application/vnd.github+json" },
    });

    if (res.status === 404) {
      sawValidFolderResponse = true;
      continue;
    }
    if (!res.ok) {
      throw new Error(`GitHub API HTTP ${res.status}`);
    }

    sawValidFolderResponse = true;
    const entries = await res.json();
    if (!Array.isArray(entries)) continue;

    const pdfs = entries
      .filter((entry) => entry && entry.type === "file" && /\.pdf$/i.test(entry.name))
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" }));

    if (pdfs.length) {
      const file = pdfs[pdfs.length - 1];
      const version = file.sha ? file.sha.slice(0, 8) : String(Date.now());
      const relativeUrl = `./${encodeURIComponent(folder)}/${encodeURIComponent(file.name)}?v=${encodeURIComponent(version)}`;
      const rawUrl = file.download_url || relativeUrl;
      return {
        found: true,
        filename: file.name,
        folder,
        url: isGitHubPages ? relativeUrl : rawUrl,
        fallbackUrl: rawUrl,
        downloadUrl: isGitHubPages ? relativeUrl : rawUrl,
        size: file.size || 0,
        updatedAt: "",
      };
    }
  }

  if (sawValidFolderResponse) {
    return { found: false, message: "No PDF file found inside New Resume Box or resume folder." };
  }
  return null;
};

const fetchLatestResumeInfo = async () => {
  // 1) Node.js / Express backend (AI Studio preview or self-hosted Node server)
  try {
    const response = await fetch(`/api/resume?t=${Date.now()}`, { cache: "no-store" });
    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const data = await response.json();
      if (response.ok && data?.found && data.url) {
        lastResolvedResume = data;
        syncResumeDownloadLinks(data);
        return data;
      }
      if (response.status === 404 && data && data.found === false) {
        lastResolvedResume = null;
        return { found: false, message: data.message || "No PDF file found inside New Resume Box or resume folder." };
      }
    }
  } catch {
    // Static hosting without /api/resume (e.g., GitHub Pages)
  }

  // 2) Dynamic auto-discovery on GitHub Pages via GitHub Contents API
  try {
    const ghInfo = await fetchResumeFromGitHub();
    if (ghInfo) {
      if (ghInfo.found) {
        lastResolvedResume = ghInfo;
        syncResumeDownloadLinks(ghInfo);
      } else {
        lastResolvedResume = null;
      }
      return ghInfo;
    }
  } catch {
    // GitHub API unavailable or rate-limited; fall through to direct static check
  }

  // 3) Direct static file probe fallback (offline / API rate-limited)
  const staticHit = await probeStaticResume();
  if (staticHit) {
    lastResolvedResume = staticHit;
    syncResumeDownloadLinks(staticHit);
    return staticHit;
  }

  lastResolvedResume = STATIC_RESUME_FALLBACK;
  syncResumeDownloadLinks(STATIC_RESUME_FALLBACK);
  return STATIC_RESUME_FALLBACK;
};

const renderPdfPages = async (pdfDoc, info) => {
  if (!resumePagesEl || !resumeViewer) return;
  const currentGen = ++renderGeneration;
  resumePagesEl.innerHTML = "";

  const availableWidth = Math.max(260, resumeViewer.clientWidth - 48);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum += 1) {
    const page = await pdfDoc.getPage(pageNum);
    if (currentGen !== renderGeneration) return;

    const baseViewport = page.getViewport({ scale: 1 });
    const fitScale = Math.min(availableWidth / baseViewport.width, 1.85);
    const scale = Math.max(0.5, fitScale * resumeZoom);
    const viewport = page.getViewport({ scale });

    const pageWrap = document.createElement("div");
    pageWrap.className = "resume-page";
    pageWrap.style.width = `${Math.floor(viewport.width)}px`;

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    canvas.width = Math.floor(viewport.width * dpr);
    canvas.height = Math.floor(viewport.height * dpr);
    canvas.style.width = `${Math.floor(viewport.width)}px`;
    canvas.style.height = `${Math.floor(viewport.height)}px`;
    ctx.scale(dpr, dpr);

    pageWrap.appendChild(canvas);
    resumePagesEl.appendChild(pageWrap);

    await page.render({ canvasContext: ctx, viewport }).promise;
    if (currentGen !== renderGeneration) return;
  }

  if (resumeStatusEl) {
    resumeStatusEl.hidden = true;
  }
  if (resumeMetaEl) {
    const pageLabel = pdfDoc.numPages === 1 ? "1 page" : `${pdfDoc.numPages} pages`;
    const dateLabel = info.updatedAt
      ? ` · Updated ${new Date(info.updatedAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}`
      : "";
    resumeMetaEl.textContent = `${info.filename} · ${pageLabel}${dateLabel}`;
  }
  if (resumeZoomValEl) {
    resumeZoomValEl.textContent = `${Math.round(resumeZoom * 100)}%`;
  }
};

const fetchPdfBytesWithFallback = async (info) => {
  const urls = [info.url];
  if (info.fallbackUrl && info.fallbackUrl !== info.url) {
    urls.push(info.fallbackUrl);
  }
  let lastError = null;
  for (const targetUrl of urls) {
    try {
      const pdfResponse = await fetch(targetUrl, { cache: "no-store" });
      if (!pdfResponse.ok) {
        lastError = new Error(`HTTP ${pdfResponse.status}`);
        continue;
      }
      const bytes = await pdfResponse.arrayBuffer();
      if (bytes.byteLength > 0) {
        return { bytes, resolvedUrl: targetUrl };
      }
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError || new Error("Unable to fetch PDF file.");
};

const openResumePreview = async () => {
  if (!resumeModal) return;
  resumeModal.hidden = false;
  syncBodyLock();
  resumeModal.querySelector("[data-close-overlay].icon-close")?.focus();

  if (resumeStatusEl) {
    resumeStatusEl.hidden = false;
    resumeStatusEl.textContent = "Loading latest résumé from your folder…";
  }

  const info = await fetchLatestResumeInfo();
  if (!info.found) {
    if (resumePagesEl) resumePagesEl.innerHTML = "";
    if (resumeMetaEl) resumeMetaEl.textContent = "No PDF found";
    if (resumeStatusEl) resumeStatusEl.textContent = info.message || "Upload a PDF into New Resume Box to preview it here.";
    return;
  }

  try {
    if (!loadedPdfDoc || loadedPdfUrl !== info.url) {
      const { bytes, resolvedUrl } = await fetchPdfBytesWithFallback(info);
      const pdfjsLib = await getPdfJs();
      loadedPdfDoc = await pdfjsLib.getDocument({ data: bytes }).promise;
      loadedPdfUrl = info.url;
      if (resolvedUrl !== info.url) {
        syncResumeDownloadLinks({ ...info, url: resolvedUrl, downloadUrl: resolvedUrl });
      }
    }

    await renderPdfPages(loadedPdfDoc, info);
  } catch (error) {
    console.error("Failed to render PDF preview:", error);
    if (resumeStatusEl) {
      resumeStatusEl.hidden = false;
      resumeStatusEl.textContent = "Could not render the preview inline. Use Download PDF above to view the latest file.";
    }
    if (resumeMetaEl) {
      resumeMetaEl.textContent = info.filename;
    }
  }
};

document.querySelectorAll("[data-open-resume]").forEach((btn) => {
  btn.addEventListener("click", () => {
    lastFocusedTrigger = btn;
    openResumePreview();
  });
});

// Warm download links early so clicking Download PDF directly always grabs the latest file
fetchLatestResumeInfo().catch(() => {});

const applyResumeZoom = async (delta) => {
  const next = Math.max(0.75, Math.min(2, Math.round((resumeZoom + delta) * 100) / 100));
  if (next === resumeZoom || !loadedPdfDoc) return;
  resumeZoom = next;
  if (resumeZoomValEl) resumeZoomValEl.textContent = `${Math.round(resumeZoom * 100)}%`;
  const info = lastResolvedResume || STATIC_RESUME_FALLBACK;
  if (info?.found && loadedPdfDoc) {
    await renderPdfPages(loadedPdfDoc, info);
  }
};

resumeZoomInBtn?.addEventListener("click", () => applyResumeZoom(0.25));
resumeZoomOutBtn?.addEventListener("click", () => applyResumeZoom(-0.25));

// Sync download button links on initial load so even Hero Download PDF uses the latest uploaded file
fetchLatestResumeInfo();

document.querySelectorAll("[data-close-overlay]").forEach((el) => {
  el.addEventListener("click", closeAllOverlays);
});

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeAllOverlays();
  } else if (caseDrawer && !caseDrawer.hidden) {
    if (event.key === "ArrowLeft") renderCaseDrawer(activeCaseIndex - 1);
    else if (event.key === "ArrowRight") renderCaseDrawer(activeCaseIndex + 1);
  }
});

// Progressive scroll-reveal choreography
if (!prefersReducedMotion && "IntersectionObserver" in window) {
  const revealTargets = [
    ...document.querySelectorAll(".metrics, .strength, .skill-card, .project-card, .timeline-item, .education-card, .contact"),
  ];

  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.remove("reveal-pending");
        entry.target.classList.add("is-revealed");
        revealObserver.unobserve(entry.target);
      });
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
  );

  revealTargets.forEach((el) => {
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.92) {
      el.classList.add("is-revealed");
    } else {
      el.classList.add("reveal-pending");
      revealObserver.observe(el);
    }
  });
}

// Reading progress bar, active nav links & section quick-jump rail
{
  const trackedIds = ["top", "about", "skills", "projects", "experience", "education", "contact"];
  const trackedSections = trackedIds.map((id) => document.getElementById(id)).filter(Boolean);
  let scrollSyncFrame;

  const updateScrollChrome = () => {
    scrollSyncFrame = undefined;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const pct = Math.max(0, Math.min(100, (window.scrollY / maxScroll) * 100));
    if (readingProgressBar) {
      readingProgressBar.style.transform = `scaleX(${pct / 100})`;
    }

    let activeId = "top";
    if (document.documentElement.scrollHeight - (window.scrollY + window.innerHeight) <= 72) {
      activeId = "contact";
    } else {
      const marker = window.scrollY + window.innerHeight * 0.32;
      trackedSections.forEach((sec) => {
        if (sec.offsetTop <= marker) {
          activeId = sec.id;
        }
      });
    }

    navLinks.forEach((link) => {
      const targetId = link.getAttribute("href")?.slice(1);
      const isActive = Boolean(activeId && targetId === activeId);
      link.classList.toggle("is-active", isActive);
      if (isActive) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });

    railLinks.forEach((link) => {
      const targetId = link.getAttribute("href")?.slice(1);
      const isActive = Boolean(activeId && targetId === activeId);
      link.classList.toggle("is-active", isActive);
      if (isActive) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  };

  const scheduleScrollChrome = () => {
    if (scrollSyncFrame === undefined) {
      scrollSyncFrame = window.requestAnimationFrame(updateScrollChrome);
    }
  };

  window.addEventListener("scroll", scheduleScrollChrome, { passive: true });
  window.addEventListener("resize", scheduleScrollChrome);
  updateScrollChrome();
}

// Persistent curiosity-driven cat companion with per-section poses & moods
if (buddy && buddyCharacter && buddyBubble && buddyCopy) {
  const sections = [...document.querySelectorAll("[data-buddy-message]")];
  const actionClasses = ["buddy--action-wave", "buddy--action-think", "buddy--action-point", "buddy--action-present", "buddy--action-walk"];
  let activeSection;
  let showingAlt = false;
  let tuckedForCurrentSection = false;
  let actionTimer;
  let swapTimer;
  let scrollFrame;

  const setBubbleText = (text, tag, animate = true) => {
    if (buddyTag && tag) {
      buddyTag.textContent = tag;
    }
    if (!animate || prefersReducedMotion) {
      buddyCopy.textContent = text;
      return;
    }
    window.clearTimeout(swapTimer);
    buddyCopy.classList.add("buddy__copy--swap");
    swapTimer = window.setTimeout(() => {
      buddyCopy.textContent = text;
      buddyCopy.classList.remove("buddy__copy--swap");
    }, 130);
  };

  const triggerAction = (section) => {
    if (!section) return;
    const actionClass = `buddy--action-${section.dataset.buddyAction || "wave"}`;
    buddy.classList.remove(...actionClasses, "buddy--pulse");
    window.clearTimeout(actionTimer);
    void buddy.offsetWidth;
    buddy.classList.add(actionClass, "buddy--pulse");
    actionTimer = window.setTimeout(() => buddy.classList.remove(actionClass, "buddy--pulse"), 950);
  };

  const showComment = (message, section = activeSection, { animate = true, hop = false } = {}) => {
    buddyBubble.hidden = false;
    buddy.classList.add("buddy--speaking");
    buddyCharacter.setAttribute("aria-expanded", "true");
    setBubbleText(message, section?.dataset.buddyTag || "Note", animate);
    if (hop) {
      triggerAction(section);
    }
  };

  const tuckComment = () => {
    tuckedForCurrentSection = true;
    buddyBubble.hidden = true;
    buddy.classList.remove("buddy--speaking");
    buddyCharacter.setAttribute("aria-expanded", "false");
  };

  const pickActiveSection = () => {
    if (!sections.length) return undefined;
    if (window.scrollY < 48) {
      return sections[0];
    }
    const scrollBottom = window.scrollY + window.innerHeight;
    if (document.documentElement.scrollHeight - scrollBottom <= 72) {
      return sections[sections.length - 1];
    }

    const marker = window.innerHeight * 0.44;
    const matches = sections.filter((candidate) => {
      const rect = candidate.getBoundingClientRect();
      return rect.top <= marker && rect.bottom >= marker;
    });

    if (matches.length) {
      return matches.reduce((smallest, candidate) => (
        candidate.getBoundingClientRect().height < smallest.getBoundingClientRect().height ? candidate : smallest
      ));
    }

    return sections.reduce((nearest, candidate) => {
      const rect = candidate.getBoundingClientRect();
      const distance = marker < rect.top ? rect.top - marker : marker - rect.bottom;
      const nearestRect = nearest.getBoundingClientRect();
      const nearestDistance = marker < nearestRect.top ? nearestRect.top - marker : marker - nearestRect.bottom;
      return distance < nearestDistance ? candidate : nearest;
    }, sections[0]);
  };

  const updateBuddyForScroll = (initial = false) => {
    scrollFrame = undefined;
    const section = pickActiveSection();
    if (!section || section === activeSection) {
      return;
    }

    activeSection = section;
    showingAlt = false;
    tuckedForCurrentSection = false;
    buddy.dataset.pose = section.dataset.buddyAction || "wave";
    showComment(section.dataset.buddyMessage, section, { animate: !initial, hop: !initial });
  };

  const scheduleBuddyUpdate = () => {
    if (scrollFrame === undefined) {
      scrollFrame = window.requestAnimationFrame(() => updateBuddyForScroll(false));
    }
  };

  buddyCharacter.addEventListener("click", () => {
    if (tuckedForCurrentSection || buddyBubble.hidden) {
      tuckedForCurrentSection = false;
      const text = showingAlt
        ? activeSection?.dataset.buddyAlt || activeSection?.dataset.buddyMessage
        : activeSection?.dataset.buddyMessage;
      showComment(text || "Curious what else is hiding in the data?", activeSection, { animate: true, hop: true });
      return;
    }
    if (activeSection?.dataset.buddyAlt) {
      showingAlt = !showingAlt;
      showComment(showingAlt ? activeSection.dataset.buddyAlt : activeSection.dataset.buddyMessage, activeSection, { animate: true, hop: true });
    } else {
      triggerAction(activeSection);
    }
  });

  buddyDismiss?.addEventListener("click", () => {
    tuckComment();
    buddyCharacter.focus();
  });

  window.addEventListener("scroll", scheduleBuddyUpdate, { passive: true });
  window.addEventListener("resize", scheduleBuddyUpdate);
  updateBuddyForScroll(true);
}
