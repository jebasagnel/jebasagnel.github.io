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
const year = document.querySelector("#year");
const creativeEntry = document.querySelector("#creative-entry");
const portfolioShell = document.querySelector("#portfolio-shell");
const creativeEntryFrame = creativeEntry?.querySelector("iframe");

const mainContent = document.querySelector("#main");
const navLinks = [...document.querySelectorAll(".desktop-nav a, .mobile-nav a")];
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const ALLOWED_SECTIONS = new Set(["portfolio", "top", "about", "skills", "projects", "experience", "education", "contact"]);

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

const dismissCreativeEntry = () => {
  if (!creativeEntry || creativeEntry.classList.contains("creative-entry--leaving")) {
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
    creativeEntry.remove();
  }, 720);
  return true;
};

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
      // Ignore history restrictions in sandboxed preview frames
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
      // Ignore postMessage failures when frame is tearing down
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

if (soundToggle && ambientAudio) {
  const musicVolume = 0.18;
  const musicStartVolume = 0.12;
  let fadeFrame;

  ambientAudio.volume = musicStartVolume;

  const postAudioState = () => {
    if (!creativeEntryFrame?.contentWindow) {
      return;
    }

    creativeEntryFrame.contentWindow.postMessage({
      type: "portfolio-audio-state",
      playing: !ambientAudio.paused,
      muted: ambientAudio.muted,
      blocked: soundToggle.classList.contains("sound-toggle--blocked"),
    }, getTargetOrigin());
  };

  const updateSoundToggle = () => {
    const isPlaying = !ambientAudio.paused;
    const isAudible = isPlaying && !ambientAudio.muted;
    const label = !isPlaying
      ? "Play background music"
      : isAudible
        ? "Mute background music"
        : "Unmute background music";
    const title = !isPlaying && soundToggle.classList.contains("sound-toggle--blocked")
      ? "Autoplay is blocked; tap here to start the music"
      : label;

    soundToggle.setAttribute("aria-label", label);
    soundToggle.setAttribute("title", title);
    soundToggle.setAttribute("aria-pressed", String(isAudible));
    postAudioState();
  };

  const fadeMusicIn = () => {
    window.cancelAnimationFrame(fadeFrame);
    const startingVolume = Math.min(ambientAudio.volume, musicVolume);
    let fadeStartedAt;

    const fade = (timestamp) => {
      if (fadeStartedAt === undefined) {
        fadeStartedAt = timestamp;
      }

      const progress = Math.min((timestamp - fadeStartedAt) / 1800, 1);
      ambientAudio.volume = startingVolume + (musicVolume - startingVolume) * progress;

      if (progress < 1) {
        fadeFrame = window.requestAnimationFrame(fade);
      } else {
        fadeFrame = undefined;
      }
    };

    fadeFrame = window.requestAnimationFrame(fade);
  };

  const tryPlayAmbientAudio = () => {
    ambientAudio.play().then(() => {
      soundToggle.classList.remove("sound-toggle--blocked");
      fadeMusicIn();
      updateSoundToggle();
    }).catch((error) => {
      const autoplayBlocked = error.name === "NotAllowedError";
      const label = autoplayBlocked ? "Play background music" : "Background music unavailable";
      soundToggle.setAttribute("aria-label", label);
      soundToggle.setAttribute("title", autoplayBlocked ? "Autoplay is blocked; click to start the music" : label);
      soundToggle.setAttribute("aria-pressed", "false");
      soundToggle.classList.toggle("sound-toggle--blocked", autoplayBlocked);

      if (!autoplayBlocked) {
        soundToggle.disabled = true;
        console.error("Background music could not be played.", error);
      }
      postAudioState();
    });
  };

  const toggleAmbientAudio = () => {
    if (ambientAudio.paused) {
      soundToggle.classList.remove("sound-toggle--blocked");
      ambientAudio.muted = false;
      tryPlayAmbientAudio();
      return;
    }

    ambientAudio.muted = !ambientAudio.muted;
    if (ambientAudio.muted) {
      window.cancelAnimationFrame(fadeFrame);
      fadeFrame = undefined;
    } else {
      fadeMusicIn();
    }
    updateSoundToggle();
  };

  postAudioStateHandler = postAudioState;
  toggleAmbientAudioHandler = toggleAmbientAudio;

  soundToggle.addEventListener("click", toggleAmbientAudio);
  creativeEntryFrame?.addEventListener("load", postAudioState);

  ambientAudio.addEventListener("play", updateSoundToggle);
  ambientAudio.addEventListener("pause", updateSoundToggle);
  ambientAudio.addEventListener("ended", updateSoundToggle);
  ambientAudio.addEventListener("volumechange", updateSoundToggle);
  ambientAudio.addEventListener("error", () => {
    soundToggle.classList.remove("sound-toggle--blocked");
    soundToggle.disabled = true;
    soundToggle.setAttribute("aria-label", "Background music unavailable");
    soundToggle.setAttribute("title", "Background music unavailable");
    soundToggle.setAttribute("aria-pressed", "false");
  });

  tryPlayAmbientAudio();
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

// Progressive scroll-reveal choreography
if (!prefersReducedMotion && "IntersectionObserver" in window) {
  const revealTargets = [
    ...document.querySelectorAll(".metrics, .strength, .skill-card, .project-card, .timeline-item, .education-card, .contact"),
  ];

  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) {
          return;
        }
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

// Active navigation link indicator based on scroll position
if (navLinks.length) {
  const navSectionIds = ["about", "skills", "projects", "experience", "contact"];
  const navSections = navSectionIds
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  let navFrame;
  const updateActiveNav = () => {
    navFrame = undefined;
    const marker = window.scrollY + window.innerHeight * 0.3;
    let activeId = "";

    navSections.forEach((sec) => {
      if (sec.offsetTop <= marker) {
        activeId = sec.id;
      }
    });

    navLinks.forEach((link) => {
      const targetId = link.getAttribute("href")?.slice(1);
      const isActive = Boolean(activeId && targetId === activeId);
      link.classList.toggle("is-active", isActive);
      if (isActive) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  };

  const scheduleNavUpdate = () => {
    if (navFrame === undefined) {
      navFrame = window.requestAnimationFrame(updateActiveNav);
    }
  };

  window.addEventListener("scroll", scheduleNavUpdate, { passive: true });
  window.addEventListener("resize", scheduleNavUpdate);
  scheduleNavUpdate();
}

if (buddy && buddyCharacter && buddyBubble && buddyCopy) {
  const buddyTag = buddy.querySelector("#buddy-tag");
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
    buddy.classList.remove(...actionClasses);
    window.clearTimeout(actionTimer);
    void buddy.offsetWidth;
    buddy.classList.add(actionClass);
    actionTimer = window.setTimeout(() => buddy.classList.remove(actionClass), 950);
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
    const docHeight = document.documentElement.scrollHeight;
    if (docHeight - scrollBottom <= 72) {
      return sections[sections.length - 1];
    }

    const marker = window.innerHeight * 0.44;
    // Prefer the innermost (most specific) section/card at the viewport marker
    const matches = sections.filter((candidate) => {
      const rect = candidate.getBoundingClientRect();
      return rect.top <= marker && rect.bottom >= marker;
    });

    if (matches.length) {
      return matches.reduce((smallest, candidate) => {
        const sRect = smallest.getBoundingClientRect();
        const cRect = candidate.getBoundingClientRect();
        return cRect.height < sRect.height ? candidate : smallest;
      });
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
    // Always re-show fresh commentary when scrolling into a new section/card
    tuckedForCurrentSection = false;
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
      const nextText = showingAlt ? activeSection.dataset.buddyAlt : activeSection.dataset.buddyMessage;
      showComment(nextText, activeSection, { animate: true, hop: true });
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
