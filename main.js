const EXHIBITION_ARTWORKS = [
  { id: "art1", src: "art1.jpeg", title: "Piece I — Quiet Gaze", rating: 4.8, votes: 32 },
  { id: "art2", src: "art2.jpeg", title: "Piece II — Shadow & Ink", rating: 4.9, votes: 28 },
  { id: "art3", src: "art3.jpeg", title: "Piece III — Stand Resolve", rating: 5.0, votes: 41 },
  { id: "art4", src: "art4.jpeg", title: "Piece IV — Menacing Aura", rating: 4.8, votes: 26 },
  { id: "art5", src: "art5.jpeg", title: "Piece V — Rivals in Ink", rating: 4.9, votes: 31 },
  { id: "art6", src: "art6.jpeg", title: "Piece VI — Framed Portrait", rating: 4.9, votes: 24 },
  { id: "art7", src: "art7.jpeg", title: "Piece VII — Bearded Study", rating: 4.8, votes: 29 },
];

const ART_RATINGS_STORAGE_KEY = "aysu-art-exhibition-ratings-v1";

function initializeScrollReveal() {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reducedMotion || typeof window.IntersectionObserver !== "function") {
    return;
  }

  const cardSelector = [
    "main .highlight-card",
    "main .star-challenge",
    "main .skill-node",
    "main .about-story",
    "main .info-panel",
    "main .interest-card",
    "main .project-card",
    "main .badge-card",
    "main .contact-card",
    "main .exhibition-stage",
    "main .exhibition-rating",
    "main .art-thumbnail",
  ].join(", ");
  const blockSelector = [
    "main .page-heading",
    "main .about-section-heading",
    "main .section-heading",
    "main .game-heading",
    "main .game-progress",
    "main .contact-heading",
  ].join(", ");
  const targets = new Set(document.querySelectorAll(blockSelector));

  document.querySelectorAll("main h1, main h2, main h3, main p").forEach((element) => {
    if (
      element.closest(".profile-card") ||
      element.closest(cardSelector) ||
      element.closest(blockSelector)
    ) {
      return;
    }

    targets.add(element);
  });

  const cardGroups = new Map();
  document.querySelectorAll(cardSelector).forEach((card) => {
    const group =
      card.closest(".home-details, .about-sections, .interest-grid, .project-grid, .skill-radar, .badge-grid, .contact-grid, .art-thumbnail-strip") ||
      card.parentElement;
    const index = cardGroups.get(group) || 0;

    cardGroups.set(group, index + 1);
    card.style.setProperty("--reveal-delay", `${index * 80}ms`);
    targets.add(card);
  });

  const observer = new IntersectionObserver(
    (entries, currentObserver) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) {
          return;
        }

        entry.target.classList.add("is-revealed");
        currentObserver.unobserve(entry.target);
      });
    },
    { threshold: 0.08, rootMargin: "0px 0px -32px 0px" }
  );

  targets.forEach((element) => {
    element.setAttribute("data-scroll-reveal", "");
    observer.observe(element);
  });
}

function initializeNavigation() {
  const currentPage = window.location.pathname.split("/").pop() || "index.html";

  document.querySelectorAll(".site-nav a[data-page]").forEach((link) => {
    if (link.dataset.page === currentPage) {
      link.setAttribute("aria-current", "page");
    }
  });
}

function initializeStoryGame() {
  const challenges = document.querySelectorAll("[data-challenge]");

  if (challenges.length === 0) {
    return;
  }

  const progress = document.querySelector("#story-progress");
  const progressLabel = document.querySelector("#progress-label");
  const feedback = document.querySelector("#game-feedback");
  const completionMessage = document.querySelector("#game-complete");

  if (!progress || !progressLabel || !feedback || !completionMessage) {
    throw new Error("The story game is missing a required progress or feedback element.");
  }

  progress.max = challenges.length;
  let badgesCollected = 0;

  challenges.forEach((challenge) => {
    challenge.addEventListener("click", (event) => {
      const answer = event.target.closest("button[data-correct]");

      if (!answer || !challenge.contains(answer)) {
        return;
      }

      if (answer.dataset.correct !== "true") {
        feedback.textContent = "Not quite. Try another answer.";
        return;
      }

      const badge = challenge.closest(".badge-card");
      const badgeName = badge.querySelector("h3").textContent;
      badge.classList.add("is-unlocked");
      badge.querySelector(".badge-state").textContent = "Unlocked";
      challenge.querySelectorAll("button").forEach((button) => {
        button.disabled = true;
      });

      badgesCollected += 1;
      progress.value = badgesCollected;
      progressLabel.textContent = `${badgesCollected} of ${challenges.length} badges collected`;
      feedback.textContent = `Correct — ${badgeName} badge collected.`;

      if (badgesCollected === challenges.length) {
        completionMessage.hidden = false;
        feedback.textContent = "You collected every badge.";
      }
    });
  });
}

function initializeTimeStop() {
  const button = document.querySelector("[data-time-stop]");

  if (!button) {
    return;
  }

  const toast = document.querySelector("[data-time-stop-toast]");

  if (!toast) {
    throw new Error("The time stop button is missing its toast element.");
  }

  const audio = new Audio("freeze.wav");
  audio.preload = "auto";
  audio.volume = 1;
  audio.muted = false;
  const duration = 6500;
  const root = document.documentElement;
  const buttonLabel = button.textContent.trim();
  let isActive = false;
  let resumeTimeout;
  let countdownInterval;

  const updateTimeStopStatus = (secondsRemaining, audioError = "") => {
    button.textContent = `▶ Time Stopped (${secondsRemaining}s)...`;
    toast.textContent = `Time has stopped... ${secondsRemaining}s remaining.${audioError}`;
  };

  const finishTimeStop = () => {
    isActive = false;
    window.clearTimeout(resumeTimeout);
    window.clearInterval(countdownInterval);
    root.classList.remove("time-stopped");
    toast.hidden = true;
    button.disabled = false;
    button.textContent = buttonLabel;
    button.setAttribute("aria-pressed", "false");
    audio.pause();
  };

  button.addEventListener("click", () => {
    if (isActive) {
      return;
    }

    isActive = true;
    const startedAt = Date.now();
    let audioError = "";
    let lastSecondsRemaining = 6;

    button.disabled = true;
    button.setAttribute("aria-pressed", "true");
    audio.currentTime = 0;
    root.classList.add("time-stopped");
    toast.hidden = false;
    updateTimeStopStatus(lastSecondsRemaining);

    audio.play().catch((error) => {
      if (!isActive) {
        return;
      }

      audioError = " The sound could not be played.";
      console.warn("Time Stop audio could not be played.", error);
      updateTimeStopStatus(lastSecondsRemaining, audioError);
    });

    countdownInterval = window.setInterval(() => {
      const elapsed = Date.now() - startedAt;
      const secondsRemaining = Math.max(1, Math.floor((duration - elapsed) / 1000));

      if (secondsRemaining !== lastSecondsRemaining) {
        lastSecondsRemaining = secondsRemaining;
        updateTimeStopStatus(secondsRemaining, audioError);
      }
    }, 1000);

    resumeTimeout = window.setTimeout(finishTimeStop, duration);
  });
}

function copyTextWithFallback(text) {
  if (typeof document.execCommand !== "function") {
    throw new Error("Clipboard access is unavailable in this browser.");
  }

  const field = document.createElement("textarea");
  field.className = "clipboard-fallback";
  field.value = text;
  field.setAttribute("readonly", "");
  field.setAttribute("aria-hidden", "true");
  const activeElement = document.activeElement;
  document.body.appendChild(field);
  field.select();

  let copied = false;
  try {
    copied = document.execCommand("copy");
  } finally {
    field.remove();
    if (activeElement && typeof activeElement.focus === "function") {
      activeElement.focus();
    }
  }

  if (!copied) {
    throw new Error("The browser could not copy the email address.");
  }
}

async function copyTextToClipboard(text) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch (clipboardError) {
      try {
        copyTextWithFallback(text);
      } catch (fallbackError) {
        throw new Error(
          `Clipboard API failed: ${clipboardError.message}. Fallback copy failed: ${fallbackError.message}`
        );
      }
    }

    return;
  }

  copyTextWithFallback(text);
}

function initializeEmailCopy() {
  document.querySelectorAll("[data-copy-email]").forEach((button) => {
    const email = button.dataset.copyEmail;

    if (!email) {
      throw new Error("The email copy button is missing its address.");
    }

    const defaultLabel = button.textContent;
    let resetTimeout;

    button.addEventListener("click", async () => {
      window.clearTimeout(resetTimeout);
      button.disabled = true;

      try {
        await copyTextToClipboard(email);
        button.textContent = "Copied! ✦";
        button.dataset.copyState = "copied";
      } catch (error) {
        button.textContent = "Copy failed";
        button.dataset.copyState = "error";
        console.error("Email address could not be copied.", error);
      } finally {
        button.disabled = false;
        resetTimeout = window.setTimeout(() => {
          button.textContent = defaultLabel;
          delete button.dataset.copyState;
        }, 1800);
      }
    });
  });
}

function initializeExhibition() {
  const page = document.querySelector(".arts-page");

  if (!page) {
    return;
  }

  const stage = page.querySelector("[data-exhibition-stage]");
  const frameShell = page.querySelector(".exhibition-frame-shell");
  const stageImage = page.querySelector("[data-stage-image]");
  const stageOpenButton = page.querySelector("[data-artwork-open]");
  const pieceTitle = page.querySelector("[data-piece-title]");
  const pieceCounter = page.querySelector("[data-piece-counter]");
  const previousButton = page.querySelector("[data-art-previous]");
  const nextButton = page.querySelector("[data-art-next]");
  const mainRating = page.querySelector("[data-main-rating]");
  const thumbnails = page.querySelector("[data-art-thumbnails]");
  const storageStatus = page.querySelector("[data-rating-storage-status]");
  const lightbox = page.querySelector("[data-art-lightbox]");
  const lightboxImage = page.querySelector("[data-lightbox-image]");
  const lightboxCaption = page.querySelector("[data-lightbox-caption]");
  const lightboxClose = page.querySelector("[data-lightbox-close]");
  const lightboxPrevious = page.querySelector("[data-lightbox-prev]");
  const lightboxNext = page.querySelector("[data-lightbox-next]");

  if (
    !stage ||
    !frameShell ||
    !stageImage ||
    !stageOpenButton ||
    !pieceTitle ||
    !pieceCounter ||
    !previousButton ||
    !nextButton ||
    !mainRating ||
    !thumbnails ||
    !storageStatus ||
    !lightbox ||
    !lightboxImage ||
    !lightboxCaption ||
    !lightboxClose ||
    !lightboxPrevious ||
    !lightboxNext
  ) {
    throw new Error("The arts exhibition is missing a required stage, rating, or lightbox element.");
  }

  const artworkIds = new Set(EXHIBITION_ARTWORKS.map((artwork) => artwork.id));
  const userRatings = {};
  const ratingReactions = {};
  let storageAvailable = true;
  let currentIndex = 0;
  let activeTrigger;
  let animationTimeout;

  function showStorageError(message, error) {
    storageStatus.hidden = false;
    storageStatus.textContent = message;
    console.error("Artwork ratings could not be saved or loaded.", error);
  }

  try {
    const savedRatings = window.localStorage.getItem(ART_RATINGS_STORAGE_KEY);

    if (savedRatings) {
      const parsedRatings = JSON.parse(savedRatings);

      if (!parsedRatings || typeof parsedRatings !== "object" || Array.isArray(parsedRatings)) {
        throw new Error("Saved artwork ratings have an invalid format.");
      }

      Object.entries(parsedRatings).forEach(([artworkId, rating]) => {
        if (!artworkIds.has(artworkId) || !Number.isInteger(rating) || rating < 1 || rating > 5) {
          throw new Error(`Saved rating for "${artworkId}" is invalid.`);
        }

        userRatings[artworkId] = rating;
      });
    }
  } catch (error) {
    storageAvailable = false;
    showStorageError("Saved ratings could not be loaded. New ratings will last only for this visit.", error);
  }

  function getRatingSummary(artwork) {
    const userRating = userRatings[artwork.id];
    const totalVotes = artwork.votes + (userRating ? 1 : 0);
    const totalScore = artwork.rating * artwork.votes + (userRating || 0);

    return {
      average: (totalScore / totalVotes).toFixed(1),
      votes: totalVotes,
    };
  }

  function createRatingWidget(artwork, compact = false) {
    const widget = document.createElement("div");
    widget.className = compact ? "rating-widget rating-widget--compact" : "rating-widget";
    widget.dataset.ratingArtwork = artwork.id;

    const summary = document.createElement("div");
    summary.className = "rating-summary";

    const average = document.createElement("span");
    average.className = "rating-average";
    average.dataset.ratingAverage = "";

    const starsLabel = document.createElement("span");
    starsLabel.textContent = "★";
    starsLabel.setAttribute("aria-hidden", "true");

    const votes = document.createElement("span");
    votes.dataset.ratingVotes = "";

    summary.append(average, starsLabel, votes);

    const starGroup = document.createElement("div");
    starGroup.className = "rating-stars";
    starGroup.setAttribute("role", "group");
    starGroup.setAttribute("aria-label", `Rate ${artwork.title}`);

    for (let value = 1; value <= 5; value += 1) {
      const star = document.createElement("button");
      star.className = "rating-star";
      star.type = "button";
      star.dataset.rateArtwork = artwork.id;
      star.dataset.ratingValue = String(value);
      star.setAttribute("aria-label", `${value} star${value === 1 ? "" : "s"} for ${artwork.title}`);
      star.setAttribute("aria-pressed", "false");
      star.textContent = "★";
      starGroup.append(star);
    }

    const reaction = document.createElement("p");
    reaction.className = "rating-reaction";
    reaction.dataset.ratingReaction = "";
    reaction.setAttribute("role", "status");
    reaction.setAttribute("aria-live", "polite");
    reaction.hidden = true;

    widget.append(summary, starGroup, reaction);
    return widget;
  }

  function createThumbnail(artwork, index) {
    const card = document.createElement("article");
    card.className = "art-thumbnail";
    card.dataset.artThumbnail = artwork.id;
    card.dataset.artIndex = String(index);

    const selectButton = document.createElement("button");
    selectButton.className = "art-thumbnail-select";
    selectButton.type = "button";
    selectButton.dataset.selectArtwork = artwork.id;
    selectButton.setAttribute("aria-label", `Show ${artwork.title} on the exhibition stage`);
    selectButton.setAttribute("aria-pressed", "false");

    const image = document.createElement("img");
    image.className = "art-thumbnail-image";
    image.src = artwork.src;
    image.alt = "";
    image.loading = "lazy";
    image.decoding = "async";

    const title = document.createElement("span");
    title.className = "art-thumbnail-title";
    title.textContent = artwork.title;
    selectButton.append(image, title);
    card.append(selectButton, createRatingWidget(artwork, true));

    selectButton.addEventListener("click", () => {
      const direction = index >= currentIndex ? "next" : "previous";
      renderArtwork(index, direction);
    });

    return card;
  }

  function ratingReaction(value) {
    if (value === 5) {
      return "S-RANK MASTERPIECE! ✦";
    }

    if (value === 4) {
      return "A beautiful piece! ✦";
    }

    if (value === 3) {
      return "A thoughtful choice.";
    }

    return "Thanks for sharing your rating.";
  }

  function renderRatingWidget(widget, artwork, animateReaction = false) {
    const summary = getRatingSummary(artwork);
    const average = widget.querySelector("[data-rating-average]");
    const votes = widget.querySelector("[data-rating-votes]");
    const reaction = widget.querySelector("[data-rating-reaction]");
    const userRating = userRatings[artwork.id] || 0;

    average.textContent = summary.average;
    votes.textContent = `${summary.votes} ${summary.votes === 1 ? "vote" : "votes"}`;

    widget.querySelectorAll(".rating-star").forEach((star) => {
      const value = Number(star.dataset.ratingValue);
      const preview = Number(widget.dataset.previewRating) || 0;

      star.classList.toggle("is-selected", !preview && value <= userRating);
      star.classList.toggle("is-preview", Boolean(preview) && value <= preview);
      star.setAttribute("aria-pressed", String(value === userRating));
    });

    const message = ratingReactions[artwork.id];
    reaction.hidden = !message;
    reaction.textContent = message || "";

    if (userRating === 5) {
      reaction.dataset.rank = "s";
    } else {
      delete reaction.dataset.rank;
    }

    if (message && animateReaction) {
      reaction.classList.remove("is-burst");
      void reaction.offsetWidth;
      reaction.classList.add("is-burst");
    } else {
      reaction.classList.remove("is-burst");
    }
  }

  function renderArtwork(index, direction = "next") {
    currentIndex = (index + EXHIBITION_ARTWORKS.length) % EXHIBITION_ARTWORKS.length;
    const artwork = EXHIBITION_ARTWORKS[currentIndex];
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    window.clearTimeout(animationTimeout);
    stage.classList.remove("is-switching");
    stage.dataset.direction = direction;
    stage.offsetWidth;

    if (!reducedMotion) {
      stage.classList.add("is-switching");
      animationTimeout = window.setTimeout(() => stage.classList.remove("is-switching"), 650);
    }

    stageImage.src = artwork.src;
    stageImage.alt = artwork.title;
    stageOpenButton.dataset.artIndex = String(currentIndex);
    stageOpenButton.setAttribute("aria-label", `Open ${artwork.title} in the full-screen viewer`);
    pieceTitle.textContent = artwork.title;
    pieceCounter.textContent = `${String(currentIndex + 1).padStart(2, "0")} / ${String(EXHIBITION_ARTWORKS.length).padStart(2, "0")}`;
    mainRating.replaceChildren(createRatingWidget(artwork));

    thumbnails.querySelectorAll("[data-art-thumbnail]").forEach((thumbnail, thumbnailIndex) => {
      const isCurrent = thumbnailIndex === currentIndex;
      const selectButton = thumbnail.querySelector("[data-select-artwork]");

      thumbnail.classList.toggle("is-current", isCurrent);
      selectButton.setAttribute("aria-pressed", String(isCurrent));
    });

    EXHIBITION_ARTWORKS.forEach((item) => {
      page.querySelectorAll(`[data-rating-artwork="${item.id}"]`).forEach((widget) => {
        renderRatingWidget(widget, item);
      });
    });

    if (lightbox.open) {
      updateLightboxArtwork();
    }
  }

  function updateLightboxArtwork() {
    const artwork = EXHIBITION_ARTWORKS[currentIndex];
    lightboxImage.src = artwork.src;
    lightboxImage.alt = artwork.title;
    lightboxCaption.textContent = artwork.title;
  }

  EXHIBITION_ARTWORKS.forEach((artwork, index) => {
    thumbnails.append(createThumbnail(artwork, index));

    if (userRatings[artwork.id]) {
      ratingReactions[artwork.id] = ratingReaction(userRatings[artwork.id]);
    }
  });

  stage.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      renderArtwork(currentIndex - 1, "previous");
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      renderArtwork(currentIndex + 1, "next");
    }
  });

  previousButton.addEventListener("click", () => renderArtwork(currentIndex - 1, "previous"));
  nextButton.addEventListener("click", () => renderArtwork(currentIndex + 1, "next"));
  stageOpenButton.addEventListener("click", () => {
    activeTrigger = stageOpenButton;
    updateLightboxArtwork();
    lightbox.showModal();
    lightboxClose.focus();
  });

  lightboxPrevious.addEventListener("click", () => renderArtwork(currentIndex - 1, "previous"));
  lightboxNext.addEventListener("click", () => renderArtwork(currentIndex + 1, "next"));
  lightboxClose.addEventListener("click", () => lightbox.close());

  lightbox.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) {
      return;
    }

    const clickedControl = event.target.closest(
      "[data-lightbox-prev], [data-lightbox-next], [data-lightbox-close]"
    );

    if (event.target === lightbox || (!clickedControl && !event.target.closest(".art-lightbox-image"))) {
      lightbox.close();
    }
  });

  lightbox.addEventListener("cancel", (event) => {
    event.preventDefault();
    lightbox.close();
  });

  lightbox.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      lightbox.close();
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      renderArtwork(currentIndex - 1, "previous");
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      renderArtwork(currentIndex + 1, "next");
    }
  });

  lightbox.addEventListener("close", () => {
    if (activeTrigger && activeTrigger.isConnected) {
      activeTrigger.focus();
    }
  });

  function setRatingPreview(widget, previewValue) {
    widget.dataset.previewRating = previewValue ? String(previewValue) : "";
    const artwork = EXHIBITION_ARTWORKS.find((item) => item.id === widget.dataset.ratingArtwork);

    if (artwork) {
      renderRatingWidget(widget, artwork);
    }
  }

  function hasLeftRatingWidget(widget, relatedTarget) {
    return !(relatedTarget instanceof Node) || !widget.contains(relatedTarget);
  }

  page.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) {
      return;
    }

    const star = event.target.closest("[data-rate-artwork]");

    if (!star) {
      return;
    }

    const artworkId = star.dataset.rateArtwork;
    const rating = Number(star.dataset.ratingValue);

    if (!artworkIds.has(artworkId) || !Number.isInteger(rating) || rating < 1 || rating > 5) {
      return;
    }

    userRatings[artworkId] = rating;
    ratingReactions[artworkId] = ratingReaction(rating);

    if (storageAvailable) {
      try {
        window.localStorage.setItem(ART_RATINGS_STORAGE_KEY, JSON.stringify(userRatings));
      } catch (error) {
        storageAvailable = false;
        showStorageError("This browser blocked rating storage. Your current ratings are temporary.", error);
      }
    }

    page.querySelectorAll(`[data-rating-artwork="${artworkId}"]`).forEach((widget) => {
      renderRatingWidget(widget, EXHIBITION_ARTWORKS.find((item) => item.id === artworkId), true);
    });
  });

  page.addEventListener("pointerover", (event) => {
    if (!(event.target instanceof Element)) {
      return;
    }

    const star = event.target.closest("[data-rating-value]");
    const widget = star && star.closest("[data-rating-artwork]");

    if (star && widget) {
      setRatingPreview(widget, Number(star.dataset.ratingValue));
    }
  });

  page.addEventListener("pointerout", (event) => {
    if (!(event.target instanceof Element)) {
      return;
    }

    const widget = event.target.closest("[data-rating-artwork]");

    if (widget && hasLeftRatingWidget(widget, event.relatedTarget)) {
      setRatingPreview(widget, 0);
    }
  });

  page.addEventListener("focusin", (event) => {
    if (!(event.target instanceof Element)) {
      return;
    }

    const star = event.target.closest("[data-rating-value]");
    const widget = star && star.closest("[data-rating-artwork]");

    if (star && widget) {
      setRatingPreview(widget, Number(star.dataset.ratingValue));
    }
  });

  page.addEventListener("focusout", (event) => {
    if (!(event.target instanceof Element)) {
      return;
    }

    const widget = event.target.closest("[data-rating-artwork]");

    if (widget && hasLeftRatingWidget(widget, event.relatedTarget)) {
      setRatingPreview(widget, 0);
    }
  });

  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    frameShell.addEventListener("pointermove", (event) => {
      if (event.pointerType === "touch") {
        return;
      }

      const bounds = frameShell.getBoundingClientRect();
      const horizontalPosition = (event.clientX - bounds.left) / bounds.width;
      const verticalPosition = (event.clientY - bounds.top) / bounds.height;
      const tiltX = (0.5 - verticalPosition) * 7;
      const tiltY = (horizontalPosition - 0.5) * 7;

      stage.style.setProperty("--stage-tilt-x", `${tiltX.toFixed(2)}deg`);
      stage.style.setProperty("--stage-tilt-y", `${tiltY.toFixed(2)}deg`);
    });

    frameShell.addEventListener("pointerleave", () => {
      stage.style.setProperty("--stage-tilt-x", "0deg");
      stage.style.setProperty("--stage-tilt-y", "0deg");
    });
  }

  renderArtwork(0);
}

function initializeStarChallenge() {
  const arena = document.querySelector("#star-arena");

  if (!arena) {
    return;
  }

  const star = document.querySelector("#gold-star");
  const startButton = document.querySelector("#star-game-start");
  const scoreDisplay = document.querySelector("#star-score");
  const highScoreDisplay = document.querySelector("#star-high-score");
  const timerDisplay = document.querySelector("#star-timer");
  const rankDisplay = document.querySelector("#star-rank");
  const instructions = document.querySelector("#star-game-instructions");
  const message = document.querySelector("#star-game-message");
  const victoryBanner = document.querySelector("#star-victory-banner");

  if (
    !star ||
    !startButton ||
    !scoreDisplay ||
    !highScoreDisplay ||
    !timerDisplay ||
    !rankDisplay ||
    !instructions ||
    !message ||
    !victoryBanner
  ) {
    throw new Error("The star challenge is missing a required game element.");
  }

  let score = 0;
  let highScore = 0;
  let active = false;
  let timerId;

  function moveStar() {
    const maxLeft = Math.max(0, arena.clientWidth - star.offsetWidth);
    const maxTop = Math.max(0, arena.clientHeight - star.offsetHeight);
    star.style.left = `${Math.floor(Math.random() * (maxLeft + 1))}px`;
    star.style.top = `${Math.floor(Math.random() * (maxTop + 1))}px`;
  }

  function finishGame() {
    active = false;
    window.clearInterval(timerId);
    timerId = undefined;
    star.hidden = true;
    instructions.hidden = false;
    startButton.disabled = false;
    startButton.textContent = "Play again";
    rankDisplay.textContent = score >= 20 ? "S" : score >= 12 ? "A" : "B";
    victoryBanner.hidden = false;
    message.textContent = `Time! You caught ${score} ${score === 1 ? "star" : "stars"}. Rank ${rankDisplay.textContent}.`;
  }

  startButton.addEventListener("click", () => {
    if (active) {
      return;
    }

    score = 0;
    let remaining = 15;
    active = true;
    scoreDisplay.textContent = "0";
    timerDisplay.textContent = String(remaining);
    rankDisplay.textContent = "—";
    instructions.hidden = true;
    star.hidden = false;
    victoryBanner.hidden = true;
    startButton.disabled = true;
    startButton.textContent = "Game running…";
    message.textContent = "Catch the gold star!";
    moveStar();

    timerId = window.setInterval(() => {
      remaining -= 1;
      timerDisplay.textContent = String(remaining);

      if (remaining === 0) {
        finishGame();
      }
    }, 1000);
  });

  star.addEventListener("click", () => {
    if (!active) {
      return;
    }

    score += 1;
    scoreDisplay.textContent = String(score);

    if (score > highScore) {
      highScore = score;
      highScoreDisplay.textContent = String(highScore);
    }

    moveStar();
  });
}

initializeNavigation();
initializeStoryGame();
initializeTimeStop();
initializeEmailCopy();
initializeExhibition();
initializeStarChallenge();
initializeScrollReveal();
