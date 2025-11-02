function updateNavButtons() {
    const activeHash = window.location.hash.substring(1);
    const navButtons = document.querySelectorAll("#nav .nav-links .nav-btn");
    navButtons.forEach(btn => {
        const icon = btn.querySelector("div");
        btn.classList.remove("active");
        icon.classList.remove("material-symbols-filled");
        icon.classList.add("material-symbols-outlined");
        if (btn.id === `${activeHash}-btn`) {
            icon.classList.remove("material-symbols-outlined");
            icon.classList.add("material-symbols-filled");
            btn.classList.add("active");
        }
    });
}

async function loadHash(newHash) {
    const hash = newHash ?? window.location.hash.substring(1);
    const content = document.getElementById("content");
    const container = document.getElementById("container");
    // container.style.display = "none";
    updateNavButtons();

    const html = await fetch(`/views/${hash}.html`).then(res => res.text());
    container.innerHTML = html;
    // setTimeout(() => {
    //     container.style.display = "";
    // }, 5);

    if (typeof inZoneDefault !== "undefined") {
        inZoneDefault = false;
    }

    if (hash === "home") {
        loadLibraryScript();
    } else if (hash === "playlists") {
        loadPlaylistScript();
    } else if (hash === "zones") {
        loadZoneScript();
    }
}

window.addEventListener("hashchange", () => {
    loadHash();
});

if (!window.location.hash) {
    window.location.hash = "#home";
} else {
    loadHash();
}

function navigateTo(name) {
    const hash = `#${name.toLowerCase()}`;
    window.location.hash = hash;
}

document.getElementById("home-btn").addEventListener("click", () => {
    navigateTo("home");
});

document.getElementById("playlists-btn").addEventListener("click", () => {
    navigateTo("playlists");
});

document.getElementById("zones-btn").addEventListener("click", () => {
    navigateTo("zones");
});

document.getElementById("closeSongToQueueModalBtn").addEventListener("click", () => {
    const modal = document.getElementById("song-to-queue-modal");
    modal.style.display = "";
});