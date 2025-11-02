// Playlist management functionality
let playlists = [];
let availableSongs = [];
let currentPlaylist = null;

// Initialize playlists functionality
async function initPlaylists() {
    await loadPlaylists();
    await loadAvailableSongs();
    renderPlaylistsGrid();
    setupPlaylistEventListeners();
}

// Load playlists from server/local data
async function loadPlaylists() {
    try {
        // Try to load from server first
        const response = await fetch('/playlists');
        if (response.ok) {
            playlists = await response.json();
        } else {
            // Fallback to demo data
            playlists = [
                {
                    id: "bass",
                    name: "Bass Beats",
                    tracks: ["effin-nghtmre-daydreams"]
                },
                {
                    id: "chill",
                    name: "Chill Vibes",
                    tracks: []
                }
            ];
        }
    } catch (error) {
        console.error('Error loading playlists:', error);
        // Use demo data
        playlists = [
            {
                id: "bass",
                name: "Bass Beats", 
                tracks: ["effin-nghtmre-daydreams"]
            },
            {
                id: "chill",
                name: "Chill Vibes",
                tracks: []
            }
        ];
    }
}

// Load available songs from server/local data
async function loadAvailableSongs() {
    try {
        const response = await fetch('/music');
        if (response.ok) {
            availableSongs = await response.json();
        } else {
            // Fallback to demo data
            availableSongs = [
                {
                    id: "effin-nghtmre-daydreams",
                    name: "Daydreams",
                    artist: "Effin, NGHTMRE",
                    label: "Single"
                }
            ];
        }
    } catch (error) {
        console.error('Error loading songs:', error);
        // Use demo data
        availableSongs = [
            {
                id: "effin-nghtmre-daydreams",
                name: "Daydreams",
                artist: "Effin, NGHTMRE", 
                label: "Single"
            }
        ];
    }
}

// Render playlists grid
function renderPlaylistsGrid() {
    const grid = document.getElementById('playlists-grid');
    
    if (playlists.length === 0) {
        grid.innerHTML = `
            <div class="empty-state">
                <div class="material-symbols-outlined">library_music</div>
                <h3>No playlists yet</h3>
                <p>Create your first playlist to get started organizing your music collection.</p>
            </div>
        `;
        return;
    }
    
    grid.innerHTML = playlists.map(playlist => {
        const trackCount = playlist.tracks ? playlist.tracks.length : 0;
        const firstTrack = playlist.tracks && playlist.tracks.length > 0 
            ? availableSongs.find(song => song.id === playlist.tracks[0])
            : null;
        
        return `
            <div class="playlist-card" onclick="openPlaylist('${playlist.id}')">
                <div class="playlist-image">
                    ${firstTrack 
                        ? `<img src="${firstTrack.coverPath ?? "/images/daydreams.jpg"}" alt="Playlist cover" onerror="this.style.display='none';">`
                        : `<img src="/images/daydreams.jpg" alt="Playlist cover">`
                    }
                </div>
                <div class="playlist-details">
                    <div class="playlist-name">${escapeHtml(playlist.name)}</div>
                    <div class="song-count">${trackCount} song${trackCount !== 1 ? 's' : ''}</div>
                </div>
                <button class="playlist-options-btn material-symbols-outlined" onclick="event.stopPropagation();">more_vert</button>
            </div>
        `;
    }).join('');
}

// Open playlist detail view
function openPlaylist(playlistId) {
    currentPlaylist = playlists.find(p => p.id === playlistId);
    if (!currentPlaylist) return;
    
    // Hide list view and show detail view
    document.getElementById('playlists-list-view').style.display = 'none';
    document.getElementById('playlist-detail-view').style.display = 'block';
    
    renderPlaylistDetail();
}

// Render playlist detail view
function renderPlaylistDetail() {
    if (!currentPlaylist) return;
    
    // Update playlist header
    document.getElementById('playlist-title').textContent = currentPlaylist.name;
    const trackCount = currentPlaylist.tracks ? currentPlaylist.tracks.length : 0;
    document.getElementById('playlist-song-count').textContent = `${trackCount} song${trackCount !== 1 ? 's' : ''}`;
    
    // Update cover image
    const coverImg = document.getElementById('playlist-cover-img');
    const coverFallback = document.querySelector('.playlist-cover-fallback');
    
    if (currentPlaylist.tracks && currentPlaylist.tracks.length > 0) {
        const firstTrack = availableSongs.find(song => song.id === currentPlaylist.tracks[0]);
        if (firstTrack) {
            coverImg.src = firstTrack.coverPath ?? `/images/daydreams.jpg`;
            coverImg.style.display = 'block';
            coverFallback.style.display = 'none';
        } else {
            coverImg.style.display = 'none';
            coverFallback.style.display = 'flex';
        }
    } else {
        coverImg.style.display = 'none';
        coverFallback.style.display = 'flex';
    }
    
    // Handle image load error
    coverImg.onerror = function() {
        this.style.display = 'none';
        coverFallback.style.display = 'flex';
    };
    
    // Render songs
    renderPlaylistSongs();
}

// Render songs in playlist
function renderPlaylistSongs() {
    const songsContainer = document.getElementById('playlist-songs');
    
    if (!currentPlaylist.tracks || currentPlaylist.tracks.length === 0) {
        songsContainer.innerHTML = `
            <div class="empty-state">
                <div class="material-symbols-outlined">music_note</div>
                <h3>No songs in this playlist</h3>
                <p>Add some songs to start building your playlist.</p>
            </div>
        `;
        return;
    }
    
    const playlistSongs = currentPlaylist.tracks
        .map(trackId => availableSongs.find(song => song.id === trackId))
        .filter(song => song !== undefined);
    
    songsContainer.innerHTML = playlistSongs.map(song => `
        <div class="music-card" onclick="openSongQueueModal('${song.id}')">
            <div class="song-image">
                <img src="${song.coverPath ?? "/images/daydreams.jpg"}" alt="Album Art" onerror="this.src='/images/daydreams.jpg';" />
            </div>
            <div class="song-details">
                <div class="song-title">${escapeHtml(song.name)}</div>
                <div class="artist-name">${escapeHtml(song.artist)}</div>
                <div class="label-name">${escapeHtml(song.label || 'Unknown Label')}</div>
            </div>
            <button class="remove-song-btn material-symbols-outlined" onclick="removeSongFromPlaylist('${song.id}')" title="Remove from playlist">remove</button>
        </div>
    `).join('');
}

// Back to playlists list
function backToPlaylists() {
    document.getElementById('playlist-detail-view').style.display = 'none';
    document.getElementById('playlists-list-view').style.display = 'block';
    currentPlaylist = null;

    renderPlaylistsGrid();
}

// Setup event listeners
function setupPlaylistEventListeners() {
    // Create playlist button
    document.getElementById('create-playlist-btn').addEventListener('click', openCreatePlaylistModal);
    
    // Back button
    document.getElementById('back-to-playlists-btn').addEventListener('click', backToPlaylists);
    
    // Remove playlist button
    document.getElementById('remove-playlist-btn').addEventListener('click', openRemovePlaylistModal);
    
    // Add To Queue button
    document.getElementById('add-to-queue-btn').addEventListener('click', openQueueModal);

    // Modal close buttons
    document.getElementById('closeCreatePlaylistModalBtn').addEventListener('click', closeCreatePlaylistModal);
    document.getElementById('cancel-create-btn').addEventListener('click', closeCreatePlaylistModal);
    document.getElementById('cancel-remove-btn').addEventListener('click', closeRemovePlaylistModal);
    
    // Save playlist button
    document.getElementById('save-playlist-btn').addEventListener('click', saveNewPlaylist);
    
    // Confirm remove playlist button
    document.getElementById('confirm-remove-btn').addEventListener('click', confirmRemovePlaylist);
    
    // Enter key in playlist name input
    document.getElementById('new-playlist-name').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            saveNewPlaylist();
        }
    });
    
    // Close modals when clicking outside
    window.addEventListener('click', function(event) {
        const modals = ['create-playlist-modal', 'remove-playlist-modal'];
        modals.forEach(modalId => {
            const modal = document.getElementById(modalId);
            if (event.target === modal) {
                modal.style.display = 'none';
                if (modalId === 'create-playlist-modal') {
                    document.getElementById('new-playlist-name').value = '';
                }
            }
        });
    });
}

// Create playlist modal functions
function openCreatePlaylistModal() {
    document.getElementById('create-playlist-modal').style.display = 'flex';
    document.getElementById('new-playlist-name').focus();
}

function closeCreatePlaylistModal() {
    document.getElementById('create-playlist-modal').style.display = 'none';
    document.getElementById('new-playlist-name').value = '';
}

// Save new playlist
async function saveNewPlaylist() {
    const nameInput = document.getElementById('new-playlist-name');
    const name = nameInput.value.trim();
    
    if (!name) {
        alert('Please enter a playlist name');
        return;
    }
    
    // Check if playlist name already exists
    if (playlists.some(p => p.name.toLowerCase() === name.toLowerCase())) {
        alert('A playlist with this name already exists');
        return;
    }
    
    let newPlaylist = {
        id: generatePlaylistId(name),
        name: name,
        tracks: []
    };
    
    try {
        // Try to save to server
        const response = await fetch(`/playlist/create/${name}`, {
            method: 'POST'
        });
        
        if (response.ok) {
            newPlaylist = await response.json();
            playlists.push(newPlaylist);
            renderPlaylistsGrid();
            closeCreatePlaylistModal();
        } else {
            // Still add locally even if server fails
            playlists.push(newPlaylist);
            renderPlaylistsGrid();
            closeCreatePlaylistModal();
            console.warn('Playlist saved locally but server update failed');
        }
    } catch (error) {
        // Add locally even if network fails
        playlists.push(newPlaylist);
        renderPlaylistsGrid();
        closeCreatePlaylistModal();
        console.warn('Playlist saved locally but server update failed:', error);
    }
}

// Remove playlist modal functions
function openRemovePlaylistModal() {
    if (!currentPlaylist) return;
    
    document.getElementById('remove-playlist-name').textContent = currentPlaylist.name;
    document.getElementById('remove-playlist-modal').style.display = 'flex';
}

function closeRemovePlaylistModal() {
    document.getElementById('remove-playlist-modal').style.display = 'none';
}

// Confirm remove playlist
async function confirmRemovePlaylist() {
    if (!currentPlaylist) return;
    
    try {
        // Try to remove from server
        const response = await fetch(`/playlist/${currentPlaylist.id}`, {
            method: 'DELETE'
        });
        
        if (response.ok || response.status === 404) {
            // Remove from local array
            playlists = playlists.filter(p => p.id !== currentPlaylist.id);
            closeRemovePlaylistModal();
            backToPlaylists();
        } else {
            // Remove locally even if server fails
            playlists = playlists.filter(p => p.id !== currentPlaylist.id);
            closeRemovePlaylistModal();
            backToPlaylists();
            console.warn('Playlist removed locally but server update failed');
        }
    } catch (error) {
        // Remove locally even if network fails
        playlists = playlists.filter(p => p.id !== currentPlaylist.id);
        closeRemovePlaylistModal();
        backToPlaylists();
        console.warn('Playlist removed locally but server update failed:', error);
    }
}

// Remove song from playlist
async function removeSongFromPlaylist(songId) {
    if (!currentPlaylist || !currentPlaylist.tracks) return;
    
    const originalTracks = [...currentPlaylist.tracks];
    currentPlaylist.tracks = currentPlaylist.tracks.filter(id => id !== songId);
    
    try {
        // Try to update server
        const response = await fetch(`/playlist/${currentPlaylist.id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(currentPlaylist)
        });
        
        if (response.ok || response.status === 404) {
            // Update local playlists array
            currentPlaylist = await response.json();

            const playlistIndex = playlists.findIndex(p => p.id === currentPlaylist.id);
            if (playlistIndex !== -1) {
                playlists[playlistIndex] = currentPlaylist;
            }
            renderPlaylistDetail();
        } else {
            // Update locally even if server fails
            const playlistIndex = playlists.findIndex(p => p.id === currentPlaylist.id);
            if (playlistIndex !== -1) {
                playlists[playlistIndex] = currentPlaylist;
            }
            renderPlaylistDetail();
            console.warn('Song removed locally but server update failed');
        }
    } catch (error) {
        // Update locally even if network fails
        const playlistIndex = playlists.findIndex(p => p.id === currentPlaylist.id);
        if (playlistIndex !== -1) {
            playlists[playlistIndex] = currentPlaylist;
        }
        renderPlaylistDetail();
        console.warn('Song removed locally but server update failed:', error);
    }
}

// Utility functions
function generatePlaylistId(name) {
    return name.toLowerCase()
        .replace(/[^a-z0-9]/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '') + '-' + Date.now();
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function createQueueItem(zoneInfo, playlist) {
    console.log(playlist);
    let zoneHasSong = zoneInfo.queue.some(id => playlist.tracks.includes(id));

    const item = document.createElement("div");
    item.classList.add("zone-item");

    const addBtn = document.createElement("div");
    addBtn.classList.add("add-btn", "material-symbols-outlined");
    addBtn.textContent = zoneHasSong ? "playlist_remove" : "playlist_add";
    
    item.addEventListener("click", async () => {
        if (zoneHasSong) {
            // Remove from queue
            await fetch(`/zone/${zoneInfo.name}/playlist/${playlist.id}`, {
                method: "DELETE"
            });

            zoneHasSong = false;
            addBtn.textContent = "playlist_add";
        } else {
            // Add to queue
            await fetch(`/zone/${zoneInfo.name}/playlist/${playlist.id}`, {
                method: "PUT"
            });

            zoneHasSong = true;
            addBtn.textContent = "playlist_remove";
        }
    });

    const nameDiv = document.createElement("div");
    nameDiv.classList.add("zone-name");
    nameDiv.textContent = zoneInfo.display;

    item.appendChild(addBtn);
    item.appendChild(nameDiv);
    return item;
}

function createSongQueueItem(zoneInfo, songId) {
    let zoneHasSong = zoneInfo.queue.some(id => id === songId);

    const item = document.createElement("div");
    item.classList.add("zone-item");

    const addBtn = document.createElement("div");
    addBtn.classList.add("add-btn", "material-symbols-outlined");
    addBtn.textContent = zoneHasSong ? "playlist_remove" : "playlist_add";
    
    item.addEventListener("click", async () => {
        if (zoneHasSong) {
            // Remove from queue
            await fetch(`/zone/${zoneInfo.name}/${songId}`, {
                method: "DELETE"
            });

            zoneHasSong = false;
            addBtn.textContent = "playlist_add";
        } else {
            // Add to queue
            await fetch(`/zone/${zoneInfo.name}/${songId}`, {
                method: "PUT"
            });

            zoneHasSong = true;
            addBtn.textContent = "playlist_remove";
        }
    });

    const nameDiv = document.createElement("div");
    nameDiv.classList.add("zone-name");
    nameDiv.textContent = zoneInfo.display;

    item.appendChild(addBtn);
    item.appendChild(nameDiv);
    return item;
}

async function openQueueModal() {
    if (!currentPlaylist) return;

    const queueModal = document.getElementById("add-to-queue-modal");
    const zoneList = document.getElementById("zones-list");

    queueModal.style.display = "flex";
    zoneList.innerHTML = "";

    const response = await fetch("/zones");
    if (!response.ok) return;

    const zones = await response.json();
    zones.forEach(zone => {
        const item = createQueueItem(zone, currentPlaylist);
        zoneList.appendChild(item);
    });
}

async function openSongQueueModal(songId) {
    const queueModal = document.getElementById("song-to-queue-modal");
    const zoneList = document.getElementById("queue-zones");

    queueModal.style.display = "flex";
    zoneList.innerHTML = "";

    const response = await fetch(`/zones`);
    if (!response.ok) {
        console.log("Failed to fetch zones:", await response.text());
        return;
    }

    const zones = await response.json();
    zones.forEach(zone => {
        const item = createSongQueueItem(zone, songId);
        zoneList.appendChild(item);
    });
}

function initQueueModal() {
    const queueModal = document.getElementById("add-to-queue-modal");
    const closeBtn = document.getElementById("closeAddToQueueModalBtn");
    closeBtn.addEventListener("click", () => {
        queueModal.style.display = "";
    });
}

function loadPlaylistScript() {
    initPlaylists();
    initQueueModal();
}