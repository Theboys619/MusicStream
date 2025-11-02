function createPlaylistItem(playlist, songId) {
    const playlistList = document.getElementById("playlist-list");
    let playlistHasSong = playlist.tracks.includes(songId);

    const item = document.createElement("div");
    item.classList.add("playlist-item", "no-select");

    const addBtn = document.createElement("div");
    addBtn.classList.add("material-symbols-outlined", "add-btn");
    addBtn.textContent = playlistHasSong ? "playlist_remove" : "playlist_add";

    item.addEventListener("click", async () => {
        if (playlistHasSong) {
            // Remove from playlist
            await fetch(`/playlist/${playlist.id}/remove/${songId}`, {
                method: "DELETE"
            });

            playlistHasSong = false;

            addBtn.textContent = "playlist_add";
            console.log(`Removed song ID ${songId} from playlist ${playlist.name}`);
        } else {
            // Add to playlist
            await fetch(`/playlist/${playlist.id}/add/${songId}`, {
                method: "PUT"
            });

            playlistHasSong = true;

            addBtn.textContent = "playlist_remove";
            console.log(`Added song ID ${songId} to playlist ${playlist.name}`);
        }
    });

    const nameDiv = document.createElement("div");
    nameDiv.classList.add("playlist-name");
    nameDiv.textContent = playlist.name;

    item.appendChild(addBtn);
    item.appendChild(nameDiv);

    playlistList.appendChild(item);
}

async function openPlaylistModal(songId) {
    const playlistModal = document.getElementById("playlist-modal");
    
    playlistModal.style = "display: flex !important;";
    console.log("Open playlist modal for song ID:", songId);

    const response = await fetch("/playlists");
    const playlists = await response.json();

    if (!response.ok) {
        console.log("Failed to fetch playlists:", await response.text());
        return;
    }

    const playlistList = document.getElementById("playlist-list");
    playlistList.innerHTML = "";

    playlists.forEach(playlist => {
        createPlaylistItem(playlist, songId);
    });
}

function closePlaylistModal() {
    const playlistModal = document.getElementById("playlist-modal");
    
    playlistModal.style.display = "";
}

function createMusicCard(music) {
    const musicList = document.querySelector(".music-grid");

    const card = document.createElement("div");
    card.classList.add("music-card");

    card.addEventListener("click", (e) => {
        // Open song queue modal
        if (e.target.classList.contains("add-to-playlist-btn")) return;
        openSongQueueModal(music.id);
    });
    
    const songImage = document.createElement("div");
    songImage.classList.add("song-image");
    const img = document.createElement("img");
    img.src = music?.coverPath ?? "/images/daydreams.jpg";
    songImage.appendChild(img);

    const songDetails = document.createElement("div");
    songDetails.classList.add("song-details");

    const title = document.createElement("div");
    title.classList.add("song-title");
    title.textContent = music.name;

    const artist = document.createElement("div");
    artist.classList.add("artist-name");
    artist.textContent = music.artist;

    const label = document.createElement("div");
    label.classList.add("label-name");
    label.textContent = music.label;

    const optionsBtn = document.createElement("button");
    optionsBtn.classList.add("add-to-playlist-btn", "material-symbols-outlined");
    optionsBtn.textContent = "more_vert";

    optionsBtn.addEventListener("click", () => {
        openPlaylistModal(music.id);
    });

    songDetails.appendChild(title);
    songDetails.appendChild(artist);
    songDetails.appendChild(label);

    card.appendChild(songImage);
    card.appendChild(songDetails);
    card.appendChild(optionsBtn);

    musicList.appendChild(card);
}

async function loadMusic() {
    const musicList = document.querySelector(".music-grid");
    musicList.innerHTML = "";

    const response = await fetch("/music");
    const musicData = await response.json();

    if (!response.ok) {
        console.log(response.text());
        return;
    };

    musicData.forEach(music => {
        createMusicCard(music);
    });
}

function showUploadView() {
    const uploadView = document.getElementById("upload-music-view");
    uploadView.style.display = "grid";
}

function hideUploadView() {
    const uploadView = document.getElementById("upload-music-view");
    uploadView.style.display = "none";
}

function hideMusicView() {
    const musicView = document.getElementById("music-view");
    musicView.style.display = "none";
}

function showMusicView() {
    const musicView = document.getElementById("music-view");
    musicView.style.display = "";
}

function loadLibraryScript() {
    const playlistModal = document.getElementById("playlist-modal");
    const closeModalBtn = document.getElementById("closeModalBtn");
    const backToMusicBtn = document.getElementById("back-to-music-btn");

    backToMusicBtn.addEventListener("click", () => {
        hideUploadView();
        showMusicView();
    });

    const uploadBtn = document.getElementById("upload-btn");
    uploadBtn.addEventListener("click", () => {
        showUploadView();
        hideMusicView();
    });


    loadMusic();

    playlistModal.addEventListener("click", (e) => {
        if (e.target === playlistModal) {
            closePlaylistModal();
        }
    });
}