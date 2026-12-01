/**
 * Arya P V — Portfolio interactions
 * Vanilla JS. No dependencies.
 */
(() => {
    "use strict";

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* Loading state ------------------------------------------------------- */
    const preloader = document.getElementById("preloader");

    function finishLoading() {
        if (!preloader || preloader.classList.contains("hidden")) return;
        preloader.classList.add("hidden");
        document.body.classList.remove("is-loading");
        document.body.classList.add("page-ready");
    }

    window.addEventListener("load", () => setTimeout(finishLoading, reduceMotion ? 0 : 320));
    setTimeout(finishLoading, reduceMotion ? 0 : 1400); // never block on a slow CDN

    /* Footer year --------------------------------------------------------- */
    const year = document.getElementById("current-year");
    if (year) year.textContent = String(new Date().getFullYear());

    /* Typing effect ------------------------------------------------------- */
    (function typing() {
        const target = document.getElementById("typed-role");
        if (!target) return;

        const roles = ["Python Developer", "Data Analyst"];
        if (reduceMotion) {
            target.textContent = roles[0];
            return;
        }

        let role = 0;
        let index = roles[0].length;
        let deleting = true;

        function tick() {
            const value = roles[role];
            index += deleting ? -1 : 1;
            target.textContent = value.slice(0, index);

            let delay = deleting ? 45 : 85;
            if (!deleting && index === value.length) {
                delay = 1700;
                deleting = true;
            } else if (deleting && index <= 1) {
                // Keep one character visible so the label never looks empty.
                index = 1;
                deleting = false;
                role = (role + 1) % roles.length;
                target.textContent = roles[role].slice(0, index);
                delay = 320;
            }
            setTimeout(tick, delay);
        }

        setTimeout(tick, 1200);
    })();

    /* Scroll chrome: progress, header, back-to-top, active nav ------------ */
    (function scrollChrome() {
        const header = document.getElementById("site-header");
        const progress = document.getElementById("scroll-progress");
        const backToTop = document.getElementById("back-to-top");
        const links = [...document.querySelectorAll(".main-nav .nav-link[href^='#']")];
        const sections = [...document.querySelectorAll("main section[id]")];
        let scheduled = false;

        function update() {
            const y = window.scrollY;
            const max = document.documentElement.scrollHeight - window.innerHeight;

            if (header) header.classList.toggle("scrolled", y > 24);
            if (backToTop) backToTop.classList.toggle("visible", y > 480);
            if (progress) progress.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
            scheduled = false;
        }

        window.addEventListener("scroll", () => {
            if (!scheduled) {
                scheduled = true;
                requestAnimationFrame(update);
            }
        }, { passive: true });
        update();

        if (backToTop) {
            backToTop.addEventListener("click", () => {
                window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
            });
        }

        if ("IntersectionObserver" in window && links.length && sections.length) {
            const observer = new IntersectionObserver((entries) => {
                const visible = entries.filter((entry) => entry.isIntersecting)
                    .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
                if (!visible) return;
                const hash = `#${visible.target.id}`;
                links.forEach((link) => link.classList.toggle("active", link.getAttribute("href") === hash));
            }, { rootMargin: "-25% 0px -58% 0px", threshold: [0.1, 0.4, 0.7] });

            sections.forEach((section) => observer.observe(section));
        }
    })();

    /* Mobile navigation --------------------------------------------------- */
    (function mobileMenu() {
        const toggle = document.getElementById("menu-toggle");
        const nav = document.getElementById("main-nav");
        if (!toggle || !nav) return;

        function setOpen(open) {
            toggle.setAttribute("aria-expanded", String(open));
            toggle.setAttribute("aria-label", open ? "Close navigation menu" : "Open navigation menu");
            nav.classList.toggle("open", open);
        }

        toggle.addEventListener("click", () => {
            setOpen(toggle.getAttribute("aria-expanded") !== "true");
        });

        nav.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => setOpen(false)));

        document.addEventListener("click", (event) => {
            if (nav.classList.contains("open") && !nav.contains(event.target) && !toggle.contains(event.target)) {
                setOpen(false);
            }
        });

        document.addEventListener("keydown", (event) => {
            if (event.key === "Escape" && nav.classList.contains("open")) {
                setOpen(false);
                toggle.focus();
            }
        });
    })();

    /* Section reveals and timelines -------------------------------------- */
    (function revealContent() {
        const reveals = [...document.querySelectorAll(".reveal")];
        const timelines = [...document.querySelectorAll("[data-timeline]")];

        if (!("IntersectionObserver" in window) || reduceMotion) {
            reveals.forEach((el) => el.classList.add("visible"));
            timelines.forEach((el) => el.classList.add("in-view"));
            return;
        }

        const revealObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add("visible");
                observer.unobserve(entry.target);
            });
        }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
        reveals.forEach((el) => revealObserver.observe(el));

        const timelineObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add("in-view");
                observer.unobserve(entry.target);
            });
        }, { threshold: 0.18 });
        timelines.forEach((el) => timelineObserver.observe(el));
    })();

    /* Skill and project filters ------------------------------------------- */
    (function filters() {
        function setup(buttons, cards, attribute) {
            buttons.forEach((button) => {
                button.addEventListener("click", () => {
                    const filter = button.dataset[attribute];
                    buttons.forEach((btn) => {
                        const active = btn === button;
                        btn.classList.toggle("active", active);
                        btn.setAttribute("aria-pressed", String(active));
                    });
                    cards.forEach((card) => {
                        const categories = (card.dataset[attribute === "skillFilter" ? "skillCat" : "projectCat"] || "").split(/\s+/);
                        card.classList.toggle("is-hidden", filter !== "all" && !categories.includes(filter));
                    });
                });
            });
        }

        const skillButtons = [...document.querySelectorAll("[data-skill-filter]")];
        const projectButtons = [...document.querySelectorAll("[data-project-filter]")];
        setup(skillButtons, [...document.querySelectorAll(".skill-card")], "skillFilter");
        setup(projectButtons, [...document.querySelectorAll(".project-card")], "projectFilter");
    })();

    /* Toast --------------------------------------------------------------- */
    const toast = document.getElementById("toast");
    let toastTimer;

    function showToast(message) {
        if (!toast) return;
        toast.textContent = message;
        toast.classList.add("show");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
    }

    /* Contact: copy email and mailto form ---------------------------------- */
    (function contact() {
        document.querySelectorAll("[data-copy]").forEach((button) => {
            button.addEventListener("click", async () => {
                const value = button.dataset.copy;
                if (!value) return;
                try {
                    await navigator.clipboard.writeText(value);
                    showToast("Email copied to clipboard!");
                } catch {
                    showToast(`Email: ${value}`);
                }
            });
        });

        const form = document.getElementById("contact-form");
        const status = document.getElementById("form-status");
        if (!form || !status) return;

        form.addEventListener("submit", (event) => {
            event.preventDefault();
            status.classList.remove("error");

            const data = new FormData(form);
            const name = String(data.get("name") || "").trim();
            const email = String(data.get("email") || "").trim();
            const subject = String(data.get("subject") || "").trim();
            const message = String(data.get("message") || "").trim();

            if (!name || !email || !subject || !message) {
                status.textContent = "Please fill in all fields before sending.";
                status.classList.add("error");
                return;
            }
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                status.textContent = "Please enter a valid email address.";
                status.classList.add("error");
                return;
            }

            const mailto = `mailto:aryavikiraman30420@gmail.com?subject=${encodeURIComponent(`[Portfolio] ${subject}`)}&body=${encodeURIComponent(`Hi Arya,\n\nName: ${name}\nEmail: ${email}\n\n${message}`)}`;
            status.textContent = "Message ready! Opening your email client...";
            showToast("Opening email draft for Arya...");
            window.location.href = mailto;
            form.reset();
        });
    })();
})();
