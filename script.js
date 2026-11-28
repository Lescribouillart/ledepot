const GOAL = 50;
    const STORAGE_KEY = "petite-tirelire-count";
const KOFI_URL = "https://ko-fi.com/basill_";
const KOFI_SESSION_KEY = "petite-tirelire-kofi-opened";
    const messages = [
      "Merci pour votre contribution !",
      "La tirelire est ravie !",
      "Encore une petite pièce ?",
      "Vous êtes généreux aujourd'hui !"
    ];

    const piggy = document.getElementById("piggy");
    const piggyZone = document.getElementById("piggyZone");
    const depositBtn = document.getElementById("depositBtn");
    const countEl = document.getElementById("count");
    const messageEl = document.getElementById("message");
    const progressFill = document.getElementById("progressFill");
    const progressTrack = document.querySelector(".progress-track");
    const progressText = document.getElementById("progressText");
    const soundToggle = document.getElementById("soundToggle");
    const celebrationBanner = document.getElementById("celebrationBanner");

    let count = Number(localStorage.getItem(STORAGE_KEY)) || 0;
    let soundEnabled = true;
    let rapidClicks = [];
    let audioContext;
    let humanActivityDetected = false;

    function isLikelyBot() {
      const userAgent = navigator.userAgent || "";
      const botPattern = /bot|crawl|spider|slurp|headless|lighthouse|google-inspectiontool/i;

      return botPattern.test(userAgent) ||
        navigator.webdriver === true ||
        Boolean(window._phantom) ||
        Boolean(window.callPhantom);
    }

    function openKofiForHumanVisitor() {
      if (sessionStorage.getItem(KOFI_SESSION_KEY) === "true") return;

      sessionStorage.setItem(KOFI_SESSION_KEY, "true");
      const kofiWindow = window.open(KOFI_URL, "_blank", "noopener,noreferrer");

      // Utilise la même page si le navigateur bloque les nouvelles fenêtres.
      if (!kofiWindow) window.location.assign(KOFI_URL);
    }

    function updateProgress() {
      const inCurrentGoal = count % GOAL;
      const progress = count > 0 && inCurrentGoal === 0 ? GOAL : inCurrentGoal;
      const percentage = (progress / GOAL) * 100;

      countEl.textContent = count;
      progressFill.style.width = percentage + "%";
      progressText.textContent = progress + " / " + GOAL;
      progressTrack.setAttribute("aria-valuenow", progress);
    }

    function randomMessage() {
      const message = messages[Math.floor(Math.random() * messages.length)];
      messageEl.textContent = message;
      messageEl.classList.remove("pop");
      void messageEl.offsetWidth;
      messageEl.classList.add("pop");
    }

    function playCoinSound() {
      if (!soundEnabled) return;
      try {
        audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
        const now = audioContext.currentTime;
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(850, now);
        oscillator.frequency.exponentialRampToValueAtTime(1350, now + .07);
        gain.gain.setValueAtTime(.12, now);
        gain.gain.exponentialRampToValueAtTime(.001, now + .22);
        oscillator.connect(gain).connect(audioContext.destination);
        oscillator.start(now);
        oscillator.stop(now + .22);
      } catch (_) {
        // Le son reste facultatif : certains navigateurs peuvent le bloquer.
      }
    }

    function animateCoin() {
      const buttonRect = depositBtn.getBoundingClientRect();
      const pigRect = piggy.getBoundingClientRect();
      const coin = document.createElement("div");
      coin.className = "falling-coin";
      coin.textContent = "$";

      const startX = buttonRect.left + buttonRect.width / 2 - 27;
      const startY = buttonRect.top - 44;
      coin.style.left = startX + "px";
      coin.style.top = startY + "px";
      coin.style.setProperty("--dx", (pigRect.left + pigRect.width * .61 - startX) + "px");
      coin.style.setProperty("--dy", (pigRect.top + 60 - startY) + "px");
      document.body.appendChild(coin);
      coin.addEventListener("animationend", () => coin.remove());
    }

    function createConfetti(originX, originY, amount = 22) {
      const colors = ["#ff7893", "#78c9ff", "#ffd83d", "#a7db83", "#b69cff"];
      for (let i = 0; i < amount; i++) {
        const piece = document.createElement("span");
        piece.className = "confetti";
        piece.style.left = originX + "px";
        piece.style.top = originY + "px";
        piece.style.background = colors[i % colors.length];
        piece.style.setProperty("--x", (Math.random() * 240 - 120) + "px");
        piece.style.setProperty("--y", (Math.random() * 170 - 100) + "px");
        piece.style.setProperty("--r", (Math.random() * 720 - 360) + "deg");
        document.body.appendChild(piece);
        piece.addEventListener("animationend", () => piece.remove());
      }
    }

    function createFirework() {
      const x = Math.random() * (window.innerWidth - 100) + 50;
      const y = Math.random() * (window.innerHeight * .55) + 50;
      const colors = ["#ff7893", "#78c9ff", "#ffd83d", "#a7db83", "#b69cff"];

      for (let i = 0; i < 28; i++) {
        const angle = (Math.PI * 2 * i) / 28;
        const distance = 55 + Math.random() * 80;
        const spark = document.createElement("span");
        spark.className = "firework";
        spark.style.left = x + "px";
        spark.style.top = y + "px";
        spark.style.color = colors[i % colors.length];
        spark.style.background = colors[i % colors.length];
        spark.style.setProperty("--fx", Math.cos(angle) * distance + "px");
        spark.style.setProperty("--fy", Math.sin(angle) * distance + "px");
        document.body.appendChild(spark);
        spark.addEventListener("animationend", () => spark.remove());
      }
    }

    function celebrate() {
      piggy.classList.remove("jump");
      piggy.classList.add("celebrate");
      celebrationBanner.classList.remove("show");
      void celebrationBanner.offsetWidth;
      celebrationBanner.classList.add("show");

      const rect = piggy.getBoundingClientRect();
      createConfetti(rect.left + rect.width / 2, rect.top + rect.height * .55, 70);
      for (let i = 0; i < 5; i++) {
        setTimeout(createFirework, i * 220);
      }
      setTimeout(() => piggy.classList.remove("celebrate"), 2300);
    }

    function handleDeposit(event) {
      if (isLikelyBot()) {
        randomMessage();
        messageEl.textContent = "Les dépôts sont réservés aux visiteurs humains.";
        return;
      }

      if (!humanActivityDetected || event?.isTrusted !== true) {
        randomMessage();
        messageEl.textContent = "Cliquez directement sur la tirelire pour déposer une pièce.";
        return;
      }

      count += 1;
      localStorage.setItem(STORAGE_KEY, String(count));
      updateProgress();
      randomMessage();
      animateCoin();
      playCoinSound();
      openKofiForHumanVisitor();

      piggy.classList.remove("jump", "happy", "shake");
      void piggy.offsetWidth;
      piggy.classList.add("jump", "happy");
      setTimeout(() => piggy.classList.remove("jump", "happy"), 850);

      const now = Date.now();
      rapidClicks = rapidClicks.filter(time => now - time < 700);
      rapidClicks.push(now);
      if (rapidClicks.length >= 3) {
        piggy.classList.remove("shake");
        void piggy.offsetWidth;
        piggy.classList.add("shake");
        setTimeout(() => piggy.classList.remove("shake"), 450);
        rapidClicks = [];
      }

      if (Math.random() < .32) {
        const rect = piggy.getBoundingClientRect();
        createConfetti(rect.left + rect.width / 2, rect.top + 80, 18);
      }

      if (count % GOAL === 0) {
        celebrate();
      }
    }

    document.addEventListener("pointerdown", () => {
      humanActivityDetected = true;
    }, { once: true });

    document.addEventListener("keydown", () => {
      humanActivityDetected = true;
    }, { once: true });

    depositBtn.addEventListener("click", handleDeposit);
    piggy.addEventListener("click", handleDeposit);

    soundToggle.addEventListener("click", () => {
      soundEnabled = !soundEnabled;
      soundToggle.textContent = soundEnabled ? "Son activé" : "Son désactivé";
      soundToggle.setAttribute("aria-pressed", String(soundEnabled));
      if (soundEnabled) playCoinSound();
    });

    // Les pupilles suivent doucement le pointeur.
    document.addEventListener("pointermove", event => {
      const rect = piggy.getBoundingClientRect();
      document.querySelectorAll(".pupil").forEach(pupil => {
        const eye = pupil.parentElement.getBoundingClientRect();
        const eyeCenterX = eye.left + eye.width / 2;
        const eyeCenterY = eye.top + eye.height / 2;
        const angle = Math.atan2(event.clientY - eyeCenterY, event.clientX - eyeCenterX);
        const distance = 4;
        pupil.style.transform = `translate(${Math.cos(angle) * distance}px, ${Math.sin(angle) * distance}px)`;
      });

      // Étincelles discrètes autour de la tirelire au survol.
      if (rect.left <= event.clientX && event.clientX <= rect.right &&
          rect.top <= event.clientY && event.clientY <= rect.bottom &&
          Math.random() < .035) {
        const spark = document.createElement("span");
        spark.className = "spark";
        spark.style.left = event.clientX + "px";
        spark.style.top = event.clientY + "px";
        spark.style.setProperty("--sx", (Math.random() * 50 - 25) + "px");
        spark.style.setProperty("--sy", (Math.random() * 50 - 25) + "px");
        document.body.appendChild(spark);
        spark.addEventListener("animationend", () => spark.remove());
      }
    });

    updateProgress();
