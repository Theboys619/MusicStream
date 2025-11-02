function setProgress(elapsed, ending, percent) {
    const progressHead = document.getElementById("progress-head");
    const progressTrack = document.getElementById("progress-track");
    const timeElapsed = document.getElementById("time-elapsed");
    const timeTotal = document.getElementById("time-total");
    const progress = document.getElementById("progress");

    progress.style.width = progressTrack.offsetWidth * (percent / 100) + "px";
    progressHead.style.marginLeft = (progressTrack.offsetWidth * (percent / 100) - 7) + "px"
    timeElapsed.textContent = formatTime(elapsed);
    timeTotal.textContent = formatTime(ending);
}

function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
}

// setProgress(45, 210, (45 / 210) * 100);

// // demo: update progress every second
// let elapsed = 5;
// const total = 210;
// setInterval(() => {
//     elapsed++;
//     const percent = (elapsed / total) * 100;
//     setProgress(elapsed, total, percent);
// }, 1000);

let lastTrackId = "";
let audio = new Audio("/zone/default/stream");
let interacted = false;
let inZoneDefault = false;

async function updatePlayerInfo() {
    if (inZoneDefault) {
        const player = document.getElementById("player");
        player.style.display = "none";
    } else {
        player.style.display = "";
    }
    
    const response = await fetch("/zone/default");
    const trackInfo = await response.json();
    if (!response.ok) return;

    const trackImage = document.getElementById("now-playing-image");
    const trackTitle = document.getElementById("now-playing-title");
    const trackArtist = document.getElementById("now-playing-artist");

    console.log(trackInfo);

    trackTitle.textContent = trackInfo?.currentTrack?.name ?? "No track playing";
    trackArtist.textContent = trackInfo?.currentTrack?.artist ?? "No track playing";

    trackImage.querySelector("img").src = trackInfo.currentTrack?.coverPath ?? "/images/daydreams.jpg";
    
    setProgress(trackInfo.elapsedTime / 1000, (trackInfo.duration + 15000) / 1000, (trackInfo.elapsedTime / (trackInfo.duration + 15000)) * 100);

    if (lastTrackId === trackInfo.currentTrack?.id) return;

    lastTrackId = trackInfo.currentTrack?.id ?? "";

    if (!lastTrackId) return;

    setTimeout(() => {
        audio.play();
    }, 2000);
}

function loadDefaultZone() {
    document.addEventListener("click", () => {
        interacted = true;

        if (audio.paused && lastTrackId != "") {
            audio.play();
        }
    });

    const progressBar = document.getElementById("progress-bar");
    progressBar.addEventListener("click", (e) => {
        const progressTrack = document.getElementById("progress-track");

        const rect = progressTrack.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const unboundPercent = (clickX / rect.width) * 100;
        const percent = Math.min(100, Math.max(0, unboundPercent));
        console.log(`Seek to ${percent}%`);
        // Implement seek functionality
    });

    setInterval(() => {
        updatePlayerInfo();
    }, 1000);
}

loadDefaultZone();