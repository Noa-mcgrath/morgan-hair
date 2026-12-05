const loader = document.querySelector(".lotus-loader");
const updateLoaderParameter = "__hairByMorganUpdate";
const pageUrl = new URL(window.location.href);
const isUpdateRefresh = pageUrl.searchParams.get(updateLoaderParameter) === "1";
if (isUpdateRefresh) {
    pageUrl.searchParams.delete(updateLoaderParameter);
    window.history.replaceState(window.history.state, "", pageUrl.href);
}

const showUpdateLoader = () => {
    if (!loader) return;
    loader.classList.add("is-update-loading");
    loader.classList.remove("is-hidden");
    loader.setAttribute("role", "status");
    loader.setAttribute("aria-label", "Loading updated website");
    document.querySelectorAll("header, main, footer").forEach((element) => {
        element.inert = true;
    });
};

if (loader) {
    if (isUpdateRefresh) showUpdateLoader();
    window.addEventListener("load", () => {
        window.setTimeout(() => {
            loader.classList.add("is-hidden");
            if (isUpdateRefresh) {
                document.querySelectorAll("header, main, footer").forEach((element) => {
                    element.inert = false;
                });
            }
        }, isUpdateRefresh ? 10000 : 3000);
    });
}

const menuToggle = document.querySelector(".nav-toggle");
const siteNav = document.querySelector("#site-nav");
if (menuToggle && siteNav) {
    const closeMenu = () => {
        menuToggle.setAttribute("aria-expanded", "false");
        siteNav.classList.remove("is-open");
    };

    menuToggle.addEventListener("click", () => {
        const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
        menuToggle.setAttribute("aria-expanded", String(!isOpen));
        siteNav.classList.toggle("is-open", !isOpen);
    });

    siteNav.addEventListener("click", (event) => {
        if (event.target instanceof HTMLAnchorElement) {
            closeMenu();
        }
    });

    window.addEventListener("scroll", () => {
        if (!siteNav.classList.contains("is-open")) return;
        const focusInMenu = siteNav.contains(document.activeElement);
        closeMenu();
        if (focusInMenu && menuToggle.getClientRects().length) {
            menuToggle.focus({ preventScroll: true });
        }
    }, { passive: true });
}

const backToTop = document.createElement("button");
backToTop.className = "back-to-top";
backToTop.type = "button";
backToTop.setAttribute("aria-label", "Back to top");
backToTop.innerHTML = `
    <svg viewBox="0 0 100 140" aria-hidden="true" focusable="false">
        <defs>
            <radialGradient id="dropBody" cx="50%" cy="70%" r="62%">
                <stop offset="0%" stop-color="#f4fbff"/>
                <stop offset="45%" stop-color="#d8ebf7"/>
                <stop offset="78%" stop-color="#aecbe3"/>
                <stop offset="100%" stop-color="#7fa5c7"/>
            </radialGradient>
            <linearGradient id="dropRim" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#9db9d4"/>
                <stop offset="45%" stop-color="#5a80a8"/>
                <stop offset="100%" stop-color="#86abcb"/>
            </linearGradient>
            <filter id="dropSoft" x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="5"/>
            </filter>
        </defs>
        <path d="M50 6 C50 26 12 60 12 94 a38 38 0 1 0 76 0 C88 60 50 26 50 6 Z"
            fill="url(#dropBody)" stroke="url(#dropRim)" stroke-width="5" stroke-linejoin="round"/>
        <ellipse cx="50" cy="100" rx="24" ry="18" fill="#ffffff" opacity="0.7" filter="url(#dropSoft)"/>
        <path d="M50 20 C49 34 47 48 46 62" stroke="#ffffff" stroke-width="4" fill="none"
            opacity="0.55" stroke-linecap="round" filter="url(#dropSoft)"/>
        <path d="M22 96 C30 106 40 110 50 110 C60 110 70 106 78 96"
            stroke="#ffffff" stroke-width="3" fill="none" opacity="0.5" filter="url(#dropSoft)"/>
        <path d="M24 84 C24 98 30 110 40 117" stroke="#ffffff" stroke-width="3.5" fill="none"
            opacity="0.45" stroke-linecap="round" filter="url(#dropSoft)"/>
    </svg>`;
backToTop.addEventListener("click", () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        window.scrollTo({ top: 0 });
        return;
    }
    if (backToTop.classList.contains("is-popping")) return;
    backToTop.classList.add("is-popping");
    window.setTimeout(() => {
        backToTop.classList.remove("is-popping");
        window.scrollTo({ top: 0 });
    }, 420);
});
document.body.append(backToTop);

const toggleBackToTop = () => {
    const visible = window.scrollY > 350;
    backToTop.classList.toggle("is-visible", visible);
    if (!visible) backToTop.classList.remove("is-popping");
};
window.addEventListener("scroll", toggleBackToTop, { passive: true });
toggleBackToTop();

const searchInput = document.querySelector("[data-search-input]");
if (searchInput instanceof HTMLInputElement) {
    const results = [...document.querySelectorAll("[data-search-result]")];
    const emptyState = document.querySelector("#search-empty");
    searchInput.addEventListener("input", () => {
        const query = searchInput.value.trim().toLowerCase();
        for (const result of results) {
            result.hidden = query.length > 0 && !result.textContent.toLowerCase().includes(query);
        }
        if (emptyState) {
            emptyState.hidden = query.length === 0 || results.some((result) => !result.hidden);
        }
    });
}

const siteVersion = document.querySelector('meta[name="site-version"]')?.content;
if (siteVersion) {
    let checkingVersion = false;
    let updateRequired = false;
    let reloading = false;

    const showSiteUpdate = () => {
        updateRequired = true;
        window.clearInterval(versionInterval);

        const dialog = document.createElement("dialog");
        dialog.className = "site-update-dialog";
        dialog.setAttribute("aria-labelledby", "site-update-title");
        dialog.setAttribute("aria-describedby", "site-update-message");
        dialog.innerHTML = `
            <p class="eyebrow">WEBSITE UPDATE</p>
            <h2 id="site-update-title">A fresh update is ready.</h2>
            <p id="site-update-message">We've published changes to Hair By Morgan.
                Please refresh to see the latest website.</p>
            <p class="site-update-countdown" role="status" aria-live="polite"></p>
            <button class="button button-dark" type="button" autofocus>Refresh now</button>
        `;
        dialog.addEventListener("cancel", (event) => event.preventDefault());
        document.body.append(dialog);

        const deadline = Date.now() + 10000;
        const countdown = dialog.querySelector(".site-update-countdown");
        let countdownInterval;
        const refresh = () => {
            if (reloading) return;
            reloading = true;
            window.clearInterval(countdownInterval);
            showUpdateLoader();
            dialog.close();
            dialog.remove();
            const refreshUrl = new URL(window.location.href);
            refreshUrl.searchParams.set(updateLoaderParameter, "1");
            window.location.replace(refreshUrl.href);
        };
        const updateCountdown = () => {
            const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
            countdown.textContent = `Refreshing automatically in ${seconds} seconds.`;
            if (seconds === 0) refresh();
        };

        dialog.querySelector("button").addEventListener("click", refresh);
        dialog.showModal();
        updateCountdown();
        countdownInterval = window.setInterval(updateCountdown, 1000);
    };

    const checkSiteVersion = async () => {
        if (document.hidden || checkingVersion || updateRequired) return;
        checkingVersion = true;
        const controller = new AbortController();
        const timeout = window.setTimeout(() => controller.abort(), 10000);
        try {
            const response = await fetch("/site-version.json", {
                cache: "no-store",
                signal: controller.signal,
            });
            if (!response.ok) {
                throw new Error(`Version check returned HTTP ${response.status}`);
            }
            const release = await response.json();
            if (!release || typeof release.version !== "string" || !release.version.trim()) {
                throw new Error("Version check returned an invalid deployment version");
            }
            if (release.version !== siteVersion) showSiteUpdate();
        } catch (error) {
            console.error("Could not check for a website update; will retry.", error);
        } finally {
            window.clearTimeout(timeout);
            checkingVersion = false;
        }
    };

    const versionInterval = window.setInterval(checkSiteVersion, 30000);
    document.addEventListener("visibilitychange", checkSiteVersion);
    window.addEventListener("focus", checkSiteVersion);
    window.addEventListener("pageshow", checkSiteVersion);
    checkSiteVersion();
}
