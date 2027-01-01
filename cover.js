/* Krishna Cinema (c) 2026 Nagaraj Pattar. All rights reserved. ID: KC-NP-7Q4X9M2 */
/* =====================================================================
   KRISHNA CINEMA — Cover Page
   Navigates directly to the untouched 3D theatre page (./theatre.html).
   ===================================================================== */
const THEATRE_URL = "./theatre.html?from=cover";

// 1. Sticky Navbar
const navbar = document.getElementById("navbar");
window.addEventListener("scroll", () => {
  navbar.classList.toggle("scrolled", window.scrollY > 36);
});

// 2. Subtle Projector Dust Motes Canvas
const canvas = document.getElementById("cinemaCanvas");
const ctx = canvas.getContext("2d");
let width = 0;
let height = 0;
let particles = [];
const PARTICLE_COUNT = 54;

function resizeCanvas() {
  width = canvas.width = window.innerWidth;
  height = canvas.height = window.innerHeight;
}

function createParticle() {
  return {
    x: Math.random() * width,
    y: Math.random() * height,
    r: Math.random() * 1.8 + 0.4,
    vx: (Math.random() - 0.5) * 0.22,
    vy: -Math.random() * 0.3 - 0.08,
    alpha: Math.random() * 0.46 + 0.12,
    gold: Math.random() > 0.35
  };
}

function initParticles() {
  particles = Array.from({ length: PARTICLE_COUNT }, createParticle);
}

let due = 0;   // 60 pictures a second, so the dust drifts at the same speed on every screen
function animateParticles(now) {
  if (now < due - 3) { requestAnimationFrame(animateParticles); return; }
  due = Math.max(due + 1000 / 60, now || 0);
  ctx.clearRect(0, 0, width, height);

  for (const p of particles) {
    p.x += p.vx;
    p.y += p.vy;

    if (p.y < -10) {
      p.y = height + 10;
      p.x = Math.random() * width;
    }
    if (p.x < -10) p.x = width + 10;
    if (p.x > width + 10) p.x = -10;

    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = p.gold
      ? `rgba(230, 184, 106, ${p.alpha})`
      : `rgba(245, 242, 235, ${p.alpha * 0.6})`;
    ctx.fill();
  }

  requestAnimationFrame(animateParticles);
}

resizeCanvas();
initParticles();
animateParticles();
window.addEventListener("resize", () => {
  resizeCanvas();
  initParticles();
});

// 3. Mouse-Reactive Spotlight Beam
const centerSpotlight = document.querySelector(".spotlight-center");
const hero = document.getElementById("hero");
if (hero && centerSpotlight) {
  hero.addEventListener("mousemove", (e) => {
    const ratio = e.clientX / window.innerWidth - 0.5;
    centerSpotlight.style.transform = `translateX(calc(-50% + ${ratio * 46}px)) rotate(${ratio * 14}deg)`;
  });
}

// 4. Scroll Reveal
const revealEls = document.querySelectorAll(".reveal");
const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12 }
);
revealEls.forEach((el) => observer.observe(el));

// 5. Hall Vantage Tabs (matching Dress Circle / Front Rows / Balcony in lib/hall.js)
const seatTabs = document.querySelectorAll(".seat-tab");
const hallViewport = document.getElementById("hallViewport");
const viewCaption = document.getElementById("viewCaption");
const previewStatus = document.getElementById("previewStatus");

const viewMeta = {
  dress: {
    caption: "Dress Circle · Balanced view and natural hall acoustics.",
    status: "View: 3D · Seat C13"
  },
  front: {
    caption: "Front Rows · Close-up perspective facing the full curved screen.",
    status: "View: 3D · Rows A–B"
  },
  balcony: {
    caption: "Balcony · Elevated upper tier overlooking the full screening hall.",
    status: "View: 3D · Balcony Tier"
  }
};

seatTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    const view = tab.dataset.view;
    seatTabs.forEach((t) => {
      t.classList.remove("is-active");
      t.setAttribute("aria-selected", "false");
    });
    tab.classList.add("is-active");
    tab.setAttribute("aria-selected", "true");
    hallViewport.dataset.view = view;
    viewCaption.textContent = viewMeta[view].caption;
    if (previewStatus) previewStatus.textContent = viewMeta[view].status;
  });
});

// 6. Velvet Curtain Enter Theatre Transition -> Opens untouched ./theatre.html
const curtainOverlay = document.getElementById("curtainOverlay");
const enterTriggers = document.querySelectorAll(".enter-trigger");

enterTriggers.forEach((btn) => {
  btn.addEventListener("click", () => {
    curtainOverlay.classList.add("is-open");
    curtainOverlay.setAttribute("aria-hidden", "false");

    setTimeout(() => {
      window.location.href = THEATRE_URL;
    }, 950);
  });
});

// 7. Load the theatre files in the background so Enter / Launch opens it faster
window.addEventListener("load", async () => {
  try {
    const html = await (await fetch(THEATRE_URL)).text();
    const doc = new DOMParser().parseFromString(html, "text/html");
    const files = [...doc.querySelectorAll("script[src]")].map((s) => s.getAttribute("src"));
    files.forEach((href) => {
      const link = document.createElement("link");
      link.rel = "prefetch";
      link.href = href;
      document.head.appendChild(link);
    });
  } catch (e) {
    // Opened straight from disk: nothing to preload
  }
});

// Coming back with the browser Back button: remove the curtain so the cover is usable
window.addEventListener("pageshow", () => {
  curtainOverlay.classList.remove("is-open");
  curtainOverlay.setAttribute("aria-hidden", "true");
});
