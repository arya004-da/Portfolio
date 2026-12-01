(() => {
  "use strict";

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const hasGsap = Boolean(window.gsap && window.ScrollTrigger);
  const themeStorageKey = "arya-colorful-lab-theme-v2";
  let radarChart = null;
  let salesChart = null;
  if (hasGsap) gsap.registerPlugin(ScrollTrigger);

  if (window.lucide) window.lucide.createIcons();
  document.getElementById("current-year").textContent = String(new Date().getFullYear());

  /* The loader builds its tiny bar chart before revealing the page. */
  const loader = document.getElementById("loader");
  const loaderValue = document.getElementById("loader-value");
  if (reducedMotion) {
    loaderValue.textContent = "100%";
    loader.classList.add("is-done");
  } else {
    let progress = 0;
    const loaderTimer = window.setInterval(() => {
      progress = Math.min(100, progress + 4 + Math.round(Math.random() * 8));
      loaderValue.textContent = `${progress}%`;
      if (progress === 100) {
        window.clearInterval(loaderTimer);
        window.setTimeout(() => loader.classList.add("is-done"), 250);
      }
    }, 55);
  }
  window.setTimeout(() => loader.classList.add("is-done"), 2200);

  /* Theme preference */
  const themeToggle = document.getElementById("theme-toggle");
  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    const dark = theme === "dark";
    themeToggle.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
    themeToggle.innerHTML = `<i data-lucide="${dark ? "moon" : "sun"}" aria-hidden="true"></i>`;
    if (window.lucide) window.lucide.createIcons();
    try {
      localStorage.setItem(themeStorageKey, theme);
    } catch (error) {
      console.warn("Theme preference could not be saved.", error);
    }
    updateChartColors();
  }
  try {
    const savedTheme = localStorage.getItem(themeStorageKey);
    if (savedTheme === "light" || savedTheme === "dark") document.documentElement.dataset.theme = savedTheme;
  } catch (error) {
    console.warn("Theme preference could not be read.", error);
  }
  applyTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
  themeToggle.addEventListener("click", () => applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark"));

  /* Hero typewriter */
  const roles = ["Data Analyst", "Python Developer", "SQL Enthusiast", "Data Storyteller"];
  const roleElement = document.getElementById("typed-role");
  if (!reducedMotion) {
    let roleIndex = 0;
    let characterIndex = roles[0].length;
    let deleting = true;
    const typeRole = () => {
      const currentRole = roles[roleIndex];
      characterIndex += deleting ? -1 : 1;
      roleElement.textContent = currentRole.slice(0, Math.max(0, characterIndex));
      let delay = deleting ? 38 : 72;
      if (characterIndex <= 0) {
        deleting = false;
        roleIndex = (roleIndex + 1) % roles.length;
        delay = 200;
      } else if (characterIndex >= currentRole.length) {
        deleting = true;
        delay = 1350;
      }
      window.setTimeout(typeRole, delay);
    };
    window.setTimeout(typeRole, 1400);
  }

  /* Sticky navigation, progress bar, and section reveals */
  const nav = document.getElementById("main-nav");
  const menuToggle = document.getElementById("menu-toggle");
  const navLinks = [...nav.querySelectorAll("a")];
  const menuOpen = (open) => {
    nav.classList.toggle("is-open", open);
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    menuToggle.innerHTML = `<i data-lucide="${open ? "x" : "menu"}" aria-hidden="true"></i>`;
    if (window.lucide) window.lucide.createIcons();
  };
  menuToggle.addEventListener("click", () => menuOpen(menuToggle.getAttribute("aria-expanded") !== "true"));
  navLinks.forEach((link) => link.addEventListener("click", () => menuOpen(false)));

  const header = document.getElementById("site-header");
  const progressBar = document.getElementById("scroll-progress");
  const navSections = navLinks.map((link) => document.querySelector(link.hash)).filter(Boolean);
  let scrollQueued = false;
  function updateActiveNav() {
    let activeSection = null;
    navSections.forEach((section) => {
      if (section.getBoundingClientRect().top <= window.innerHeight * .38) activeSection = section;
    });
    navLinks.forEach((link) => link.classList.toggle("active", activeSection && link.hash === `#${activeSection.id}`));
  }
  function updateScroll() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progressBar.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
    header.classList.toggle("is-scrolled", window.scrollY > 12);
    updateActiveNav();
    scrollQueued = false;
  }
  window.addEventListener("scroll", () => {
    if (!scrollQueued) {
      scrollQueued = true;
      window.requestAnimationFrame(updateScroll);
    }
  }, { passive: true });
  updateScroll();

  const revealItems = [...document.querySelectorAll(".reveal")];
  if (hasGsap && !reducedMotion) {
    document.body.classList.add("motion-ready", "gsap-ready");
    revealItems.forEach((item, index) => {
      gsap.fromTo(item, { autoAlpha: 0, y: 22 }, {
        autoAlpha: 1, y: 0, duration: .68, delay: (index % 4) * .045, ease: "power2.out",
        scrollTrigger: { trigger: item, start: "top 88%", once: true }
      });
    });
    gsap.to("#timeline-progress", {
      scaleY: 1, ease: "none",
      scrollTrigger: { trigger: "#journey-timeline", start: "top 74%", end: "bottom 70%", scrub: .6 }
    });
    gsap.to(".hero-blob", { y: 24, x: -8, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: .8 } });
  } else if ("IntersectionObserver" in window && !reducedMotion) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: .12 });
    revealItems.forEach((item) => revealObserver.observe(item));
  } else {
    document.body.classList.add("motion-ready");
    revealItems.forEach((item) => item.classList.add("is-visible"));
    document.getElementById("timeline-progress").style.transform = "scaleY(1)";
  }

  /* Notebook cell replay */
  const notebookOutput = document.getElementById("notebook-output");
  function runNotebook() {
    notebookOutput.classList.remove("is-running");
    if (hasGsap && !reducedMotion) {
      gsap.fromTo(notebookOutput, { autoAlpha: 0, y: 10 }, {
        autoAlpha: 1, y: 0, duration: .55, onStart: () => notebookOutput.classList.add("is-running")
      });
    } else {
      notebookOutput.classList.add("is-running");
    }
  }
  document.getElementById("run-cell").addEventListener("click", runNotebook);
  if ("IntersectionObserver" in window) {
    const notebookObserver = new IntersectionObserver((entries, observer) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      runNotebook();
      observer.disconnect();
    }, { threshold: .25 });
    notebookObserver.observe(document.getElementById("notebook"));
  } else {
    runNotebook();
  }

  /* Skill badges animate to their honest, editable levels. */
  const skillChips = [...document.querySelectorAll(".skill-chip")];
  const skillReadout = document.getElementById("skill-readout");
  function revealSkillLevels() {
    skillChips.forEach((chip) => {
      const level = Number(chip.dataset.level);
      chip.querySelector(".progress-ring").style.setProperty("--progress", `${level * 3.6}deg`);
      chip.setAttribute("aria-label", `${chip.dataset.skill}, learning level ${level} percent`);
    });
  }
  if (hasGsap && !reducedMotion) {
    skillChips.forEach((chip, index) => {
      gsap.fromTo(chip, { autoAlpha: 0, y: 10 }, {
        autoAlpha: 1, y: 0, duration: .45, delay: index * .035,
        scrollTrigger: { trigger: chip, start: "top 92%", once: true }
      });
    });
  }
  if ("IntersectionObserver" in window) {
    const skillsObserver = new IntersectionObserver((entries, observer) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      revealSkillLevels();
      observer.disconnect();
    }, { threshold: .1 });
    skillsObserver.observe(document.querySelector(".skill-board"));
  } else {
    revealSkillLevels();
  }
  skillChips.forEach((chip) => {
    const show = () => {
      skillReadout.innerHTML = `${chip.dataset.skill} · learning level ${chip.dataset.level}% <span>— growing one project at a time</span>`;
    };
    chip.addEventListener("focus", show);
    chip.addEventListener("pointerenter", show);
    chip.addEventListener("click", show);
  });

  /* Chart.js radar and monthly demo */
  const chartPalette = () => {
    const style = getComputedStyle(document.documentElement);
    return {
      ink: style.getPropertyValue("--muted").trim(),
      blue: style.getPropertyValue("--blue").trim(),
      mint: style.getPropertyValue("--mint").trim(),
      coral: style.getPropertyValue("--coral").trim(),
      lavender: style.getPropertyValue("--lavender").trim(),
      yellow: style.getPropertyValue("--yellow").trim(),
      grid: document.documentElement.dataset.theme === "dark" ? "rgba(226,235,255,.15)" : "rgba(89,112,152,.15)"
    };
  };
  // EDIT: Replace the demo radar ratings and chart values with your real self-assessment and project data.
  const radarLabels = ["Python", "SQL", "Pandas", "BI", "Viz", "Apps"];
  const radarValues = [68, 60, 66, 58, 52, 48];
  const salesLabels = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
  const salesValues = [18, 22, 19, 27, 24, 33];

  function createRadarChart() {
    if (!window.Chart || radarChart) return;
    const colors = chartPalette();
    radarChart = new Chart(document.getElementById("skills-radar"), {
      type: "radar",
      data: { labels: radarLabels, datasets: [{ label: "Learning level", data: radarValues, backgroundColor: "rgba(79,140,255,.16)", borderColor: colors.blue, pointBackgroundColor: [colors.blue, colors.lavender, colors.coral, colors.yellow, colors.mint, colors.coral], pointBorderColor: "#fff", pointRadius: 4, borderWidth: 2 }] },
      options: {
        responsive: true, maintainAspectRatio: false, animation: reducedMotion ? false : { duration: 1000 },
        plugins: { legend: { display: false }, tooltip: { backgroundColor: "#26364d", padding: 11, displayColors: false } },
        scales: { r: { min: 0, max: 100, ticks: { display: false, stepSize: 20 }, grid: { color: colors.grid }, angleLines: { color: colors.grid }, pointLabels: { color: colors.ink, font: { family: "DM Mono", size: 10 } } } }
      }
    });
  }
  function createSalesChart() {
    if (!window.Chart || salesChart) return;
    const colors = chartPalette();
    salesChart = new Chart(document.getElementById("sales-chart"), {
      type: "bar",
      data: { labels: salesLabels, datasets: [{ label: "Revenue · sample units", data: salesValues, backgroundColor: `${colors.blue}bb`, borderColor: colors.blue, borderWidth: 1, borderRadius: 8, maxBarThickness: 30, tension: .38, fill: true }] },
      options: {
        responsive: true, maintainAspectRatio: false, animation: reducedMotion ? false : { duration: 850 },
        plugins: { legend: { display: false }, tooltip: { backgroundColor: "#26364d", padding: 11, displayColors: false } },
        scales: { x: { grid: { display: false }, ticks: { color: colors.ink } }, y: { beginAtZero: true, grid: { color: colors.grid }, ticks: { color: colors.ink } } }
      }
    });
  }
  function updateChartColors() {
    if (!radarChart && !salesChart) return;
    const colors = chartPalette();
    if (radarChart) {
      radarChart.data.datasets[0].borderColor = colors.blue;
      radarChart.data.datasets[0].backgroundColor = `${colors.blue}26`;
      radarChart.options.scales.r.grid.color = colors.grid;
      radarChart.options.scales.r.angleLines.color = colors.grid;
      radarChart.options.scales.r.pointLabels.color = colors.ink;
      radarChart.update("none");
    }
    if (salesChart) {
      salesChart.data.datasets[0].backgroundColor = `${colors.blue}bb`;
      salesChart.data.datasets[0].borderColor = colors.blue;
      salesChart.options.scales.x.ticks.color = colors.ink;
      salesChart.options.scales.y.ticks.color = colors.ink;
      salesChart.options.scales.y.grid.color = colors.grid;
      salesChart.update("none");
    }
  }
  if ("IntersectionObserver" in window) {
    const chartObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        if (entry.target.id === "skills-radar") createRadarChart();
        if (entry.target.id === "sales-chart") createSalesChart();
        observer.unobserve(entry.target);
      });
    }, { threshold: .1 });
    chartObserver.observe(document.getElementById("skills-radar"));
    chartObserver.observe(document.getElementById("sales-chart"));
  } else {
    createRadarChart();
    createSalesChart();
  }
  window.addEventListener("load", () => { createRadarChart(); createSalesChart(); }, { once: true });

  document.querySelectorAll("[data-chart-type]").forEach((button) => {
    button.addEventListener("click", () => {
      if (!salesChart) createSalesChart();
      if (!salesChart) return;
      salesChart.config.type = button.dataset.chartType;
      if (button.dataset.chartType === "line") salesChart.data.datasets[0].pointRadius = 4;
      salesChart.update();
      document.querySelectorAll("[data-chart-type]").forEach((item) => {
        const active = item === button;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-pressed", String(active));
      });
    });
  });

  /* Project filters, card tilt, and magnetic controls. */
  const projectCards = [...document.querySelectorAll(".project-card")];
  const filters = [...document.querySelectorAll("[data-filter]")];
  filters.forEach((button) => {
    button.addEventListener("click", () => {
      const filter = button.dataset.filter;
      const previous = new Map(projectCards.map((card) => [card, card.getBoundingClientRect()]));
      filters.forEach((item) => {
        const active = item === button;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-pressed", String(active));
      });
      projectCards.forEach((card) => {
        card.hidden = filter !== "all" && !card.dataset.category.split(/\s+/).includes(filter);
      });
      projectCards.filter((card) => !card.hidden).forEach((card) => {
        const before = previous.get(card);
        const after = card.getBoundingClientRect();
        if (hasGsap && !reducedMotion) {
          gsap.fromTo(card, { x: before.left - after.left, y: before.top - after.top, autoAlpha: .65 }, { x: 0, y: 0, autoAlpha: 1, duration: .4, ease: "power2.out", clearProps: "transform,opacity,visibility" });
        } else if (!reducedMotion) {
          card.animate([{ opacity: .6, transform: "translateY(10px)" }, { opacity: 1, transform: "translateY(0)" }], { duration: 300, easing: "ease-out" });
        }
      });
    });
  });

  const cursorDot = document.getElementById("cursor-dot");
  if (finePointer && !reducedMotion) {
    document.body.classList.add("custom-cursor");
    window.addEventListener("pointermove", (event) => {
      cursorDot.style.transform = `translate3d(${event.clientX}px,${event.clientY}px,0) translate(-50%,-50%)`;
    }, { passive: true });
    projectCards.forEach((card) => {
      card.addEventListener("pointermove", (event) => {
        const rect = card.getBoundingClientRect();
        const rx = (event.clientX - rect.left) / rect.width - .5;
        const ry = (event.clientY - rect.top) / rect.height - .5;
        card.style.transform = `perspective(900px) rotateY(${rx * 4}deg) rotateX(${-ry * 4}deg)`;
      });
      card.addEventListener("pointerleave", () => { card.style.transform = ""; });
    });
    document.querySelectorAll(".magnetic").forEach((button) => {
      button.addEventListener("pointermove", (event) => {
        const rect = button.getBoundingClientRect();
        button.style.transform = `translate3d(${(event.clientX - rect.left - rect.width / 2) * .07}px,${(event.clientY - rect.top - rect.height / 2) * .1}px,0)`;
      });
      button.addEventListener("pointerleave", () => { button.style.transform = ""; });
    });
  }
  document.querySelectorAll(".button").forEach((button) => {
    button.addEventListener("click", (event) => {
      if (reducedMotion) return;
      const rect = button.getBoundingClientRect();
      const ripple = document.createElement("span");
      ripple.className = "button-ripple";
      ripple.style.left = `${event.clientX - rect.left}px`;
      ripple.style.top = `${event.clientY - rect.top}px`;
      button.appendChild(ripple);
      window.setTimeout(() => ripple.remove(), 600);
    });
  });

  /* Counter roll-up only begins when the statistics enter view. */
  function animateCounter(element) {
    const target = Number(element.dataset.counter);
    if (!Number.isFinite(target)) return;
    if (reducedMotion) {
      element.textContent = String(target);
      return;
    }
    if (hasGsap) {
      const counter = { value: 0 };
      gsap.to(counter, { value: target, duration: 1.4, ease: "power2.out", onUpdate: () => { element.textContent = String(Math.round(counter.value)); } });
    } else {
      const start = performance.now();
      const step = (now) => {
        const progress = Math.min(1, (now - start) / 1100);
        element.textContent = String(Math.round(target * (1 - (1 - progress) ** 3)));
        if (progress < 1) window.requestAnimationFrame(step);
      };
      window.requestAnimationFrame(step);
    }
  }
  const counters = [...document.querySelectorAll("[data-counter]")];
  if ("IntersectionObserver" in window) {
    const counterObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: .5 });
    counters.forEach((counter) => counterObserver.observe(counter));
  } else {
    counters.forEach(animateCounter);
  }

  /* Run the friendly SQL-style contact query. */
  // EDIT: Replace these demo contact channels with the public contact details you want to share.
  const contactRows = [
    ["email", '<a href="mailto:aryavikiraman30420@gmail.com">aryavikiraman30420@gmail.com</a>'],
    ["linkedin", '<a href="https://www.linkedin.com/in/arya-vikiraman-372612a8" target="_blank" rel="noopener noreferrer">LinkedIn profile ↗</a>'],
    ["github", '<a href="https://github.com/arya004-da" target="_blank" rel="noopener noreferrer">GitHub profile ↗</a>']
  ];
  const queryButton = document.getElementById("run-query");
  const queryRows = document.getElementById("query-rows");
  const queryResults = document.getElementById("query-results");
  const queryStatus = document.getElementById("query-status");
  queryButton.addEventListener("click", () => {
    queryRows.replaceChildren();
    queryResults.hidden = false;
    queryStatus.textContent = "Running query…";
    contactRows.forEach((row, index) => {
      window.setTimeout(() => {
        const tr = document.createElement("tr");
        const name = document.createElement("td");
        const value = document.createElement("td");
        name.textContent = row[0];
        value.innerHTML = row[1];
        tr.append(name, value);
        queryRows.appendChild(tr);
        queryStatus.textContent = `Query complete · ${index + 1} of ${contactRows.length} rows`;
      }, reducedMotion ? 0 : index * 160);
    });
  });

  /* Native validation plus a mailto draft keeps this static form honest. */
  document.getElementById("contact-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const formData = new FormData(form);
    const name = String(formData.get("name")).trim();
    const email = String(formData.get("email")).trim();
    const message = String(formData.get("message")).trim();
    const feedback = document.getElementById("form-feedback");
    if (!name || !email || !message) return;
    feedback.textContent = "Email draft ready — review it before sending!";
    feedback.classList.remove("is-success");
    void feedback.offsetWidth;
    feedback.classList.add("is-success");
    document.dispatchEvent(new CustomEvent("portfolio:confetti", { detail: { origin: "contact" } }));
    const subject = encodeURIComponent(`Portfolio note from ${name}`);
    const body = encodeURIComponent(`${message}\n\nFrom: ${name}\nEmail: ${email}`);
    window.location.href = `mailto:aryavikiraman30420@gmail.com?subject=${subject}&body=${body}`;
  });

  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") menuOpen(false);
  });
})();
