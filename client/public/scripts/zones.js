// Zone management functionality
let zones = [];
// let availableSongs = [];
let currentZone = null;
let updateInterval = null;

// Initialize zones functionality
async function initZones() {
    await loadZones();
    await loadAvailableSongs();
    setupZoneEventListeners();
}

function createZoneCard(zone) {
    const card = document.createElement("div");
    card.classList.add("zone-card", "no-select");
    card.setAttribute("data-zone", zone.name);
    card.addEventListener("click", () => openZone(zone.name));

    const zoneDetails = document.createElement("div");
    zoneDetails.classList.add("zone-details");

    const zoneName = document.createElement("div");
    zoneName.classList.add("zone-name");
    zoneName.textContent = zone.display ?? zone.name;

    const zoneSongCount = document.createElement("div");
    zoneSongCount.classList.add("zone-song-count");
    zoneSongCount.textContent = `${zone.queue.length} Song${zone.queue.length !== 1 ? "s" : ""}`;

    const zoneListeners = document.createElement("div");
    zoneListeners.classList.add("zone-listeners");
    zoneListeners.textContent = `${zone.totalListeners} Listener${zone.totalListeners !== 1 ? "s" : ""}`;

    const zoneStatus = document.createElement("div");
    zoneStatus.classList.add("zone-status", "material-symbols-filled", zone.isPlaying ? "status-active" : "status-inactive");
    zoneStatus.textContent = "circle";

    zoneDetails.appendChild(zoneName);
    zoneDetails.appendChild(zoneSongCount);
    zoneDetails.appendChild(zoneListeners);

    card.appendChild(zoneDetails);
    card.appendChild(zoneStatus);

    return card;
}

async function loadZones() {
    try {
        const response = await fetch("/zones");
        if (response.ok) {
            zones = await response.json();
        } else {
            console.error("Failed to load zones");
            zones = [];
        }
    } catch (error) {
        console.error("Error loading zones:", error);
        zones = [];
    }
    renderZonesList();
}

async function loadAvailableSongs() {
    try {
        const response = await fetch("/music");
        if (response.ok) {
            availableSongs = await response.json();
        } else {
            console.error("Failed to load songs");
            availableSongs = [];
        }
    } catch (error) {
        console.error("Error loading songs:", error);
        availableSongs = [];
    }
}

function renderZonesList() {
    const zonesContainer = document.getElementById("zone-card-list");
    zonesContainer.innerHTML = "";

    if (zones.length === 0) {
        zonesContainer.innerHTML = `
            <div class="empty-state">
                <div class="material-symbols-outlined">speaker_group</div>
                <h3>No zones available</h3>
                <p>No audio zones are currently configured.</p>
            </div>
        `;
        return;
    }

    zones.forEach(zone => {
        const zoneCard = createZoneCard(zone);
        zonesContainer.appendChild(zoneCard);
    });
}

// Open zone detail view
async function openZone(zoneName) {
    const zone = zones.find(z => z.name === zoneName);
    if (!zone) return;

    currentZone = zone;
    
    // Hide zones list and show detail view
    document.getElementById("zones-list-view").style.display = "none";
    document.getElementById("zone-detail-view").style.display = "block";
    
    await loadZoneDetails();
    renderZoneDetail();
    startProgressUpdates();
}

// Load detailed zone information
async function loadZoneDetails() {
    if (!currentZone) return;
    
    try {
        const response = await fetch(`/zone/${currentZone.name}`);
        if (response.ok) {
            currentZone = await response.json();
        }
    } catch (error) {
        console.error("Error loading zone details:", error);
    }
}

// Render zone detail view
function renderZoneDetail() {
    if (!currentZone) return;
    
    // Update zone header
    document.getElementById("zone-title").textContent = currentZone.display || currentZone.name;
    document.getElementById("zone-queue-count").textContent = `${currentZone.queue.length} songs in queue`;
    document.getElementById("zone-listener-count").textContent = `${currentZone.totalListeners} listeners`;
    
    // Update status indicator
    const statusIcon = document.getElementById("zone-status-icon");
    const statusText = document.getElementById("zone-status-text");
    
    if (currentZone.isPlaying) {
        statusIcon.className = "status-icon material-symbols-filled status-active";
        statusText.textContent = "Active";
    } else {
        statusIcon.className = "status-icon material-symbols-filled status-inactive";
        statusText.textContent = "Inactive";
    }
    
    // Update now playing section
    renderNowPlaying();
    
    // Update queue
    renderQueue();

    if (currentZone.name == "default") {
        inZoneDefault = true;
    } else {
        inZoneDefault = false;
    }
}

// Render now playing section
function renderNowPlaying() {
    const currentTrack = currentZone.currentTrack;
    const trackImage = document.getElementById("current-track-image");
    const trackTitle = document.getElementById("current-track-title");
    const trackArtist = document.getElementById("current-track-artist");
    
    if (currentTrack) {
        const song = availableSongs.find(s => s.id === currentTrack.id);
        if (song) {
            trackImage.src = song?.coverPath ?? "/images/daydreams.jpg";
            trackImage.onerror = () => { trackImage.src = "/images/daydreams.jpg"; };
            trackTitle.textContent = song.name;
            trackArtist.textContent = song.artist;
        } else {
            trackTitle.textContent = "Unknown Track";
            trackArtist.textContent = "Unknown Artist";
        }
        
        return updateProgressBar();
    } else {
        trackImage.src = "/images/daydreams.jpg";
        trackTitle.textContent = "No track playing";
        trackArtist.textContent = "Queue is empty";
        document.getElementById("progress-fill").style.width = "0%";
        document.getElementById("current-time").textContent = "0:00";
        document.getElementById("total-time").textContent = "0:00";
    }

    return 0;
}

// Update progress bar
function updateProgressBar() {
    if (!currentZone.currentTrack) return;
    
    const currentTime = (currentZone.elapsedTime / 1000) || 0;
    const totalTime = (currentZone.duration / 1000) || 0;
    
    if (totalTime > 0) {
        const progress = (currentTime / totalTime) * 100;
        document.getElementById("progress-fill").style.width = `${progress}%`;
    }
    
    document.getElementById("current-time").textContent = formatTime(currentTime);
    document.getElementById("total-time").textContent = formatTime(totalTime);

    return currentTime;
}

// // Format time in mm:ss
// function formatTime(seconds) {
//     const mins = Math.floor(seconds / 60);
//     const secs = Math.floor(seconds % 60);
//     return `${mins}:${secs.toString().padStart(2, '0')}`;
// }

// Render queue
function renderQueue() {
    const queueList = document.getElementById("queue-list");
    
    if (!currentZone.queue || currentZone.queue.length === 0) {
        queueList.innerHTML = `
            <div class="empty-state">
                <div class="material-symbols-outlined">queue_music</div>
                <h3>Queue is empty</h3>
                <p>Add some songs to start playing music in this zone.</p>
            </div>
        `;
        return;
    }

    if (currentZone.name == "default") {
        inZoneDefault = true;
    } else {
        inZoneDefault = false;
    }
    
    queueList.innerHTML = currentZone.queue.map((trackId, index) => {
        const song = availableSongs.find(s => s.id === trackId);
        if (!song) return '';
        
        return `
            <div class="queue-item" draggable="true" data-track-id="${trackId}" data-index="${index}">
                <div class="queue-position">${index + 1}</div>
                <div class="drag-handle material-symbols-outlined">drag_indicator</div>
                <div class="queue-track-image">
                    <img src="${song.coverPath ?? "/images/daydreams.jpg"}" alt="Track" onerror="this.src='/images/daydreams.jpg';">
                </div>
                <div class="queue-track-info">
                    <div class="queue-track-title">${escapeHtml(song.name)}</div>
                    <div class="queue-track-artist">${escapeHtml(song.artist)}</div>
                </div>
                <div class="queue-track-actions">
                    <button class="queue-action-btn remove" onclick="removeFromQueue('${trackId}')" title="Remove from queue">
                        <span class="material-symbols-outlined">close</span>
                    </button>
                </div>
            </div>
        `;
    }).join('');
    
    setupDragAndDrop();
}

// Start progress updates
function startProgressUpdates() {
    let lastTime = 0;

    if (updateInterval) {
        clearInterval(updateInterval);
    }
    
    updateInterval = setInterval(async () => {
        await loadZoneDetails();
        const time = renderNowPlaying();

        if (time < lastTime) {
            renderQueue();
        }
        lastTime = time;
    }, 1000);
}

// Stop progress updates
function stopProgressUpdates() {
    if (updateInterval) {
        clearInterval(updateInterval);
        updateInterval = null;
    }
}

// Back to zones list
function backToZones() {
    stopProgressUpdates();
    document.getElementById("zone-detail-view").style.display = "none";
    document.getElementById("zones-list-view").style.display = "block";
    currentZone = null;
    loadZones(); // Refresh zones list

    inZoneDefault = false;
}

// Setup event listeners
function setupZoneEventListeners() {
    // Back button
    document.getElementById("back-to-zones-btn").addEventListener("click", backToZones);
    
    // Playback controls
    document.getElementById("prev-track-btn").addEventListener("click", previousTrack);
    document.getElementById("next-track-btn").addEventListener("click", nextTrack);
    
    // Queue actions
    document.getElementById("add-to-queue-btn").addEventListener("click", openAddSongsModal);
    document.getElementById("clear-queue-btn").addEventListener("click", openClearQueueModal);
    
    // Modal controls
    document.getElementById("close-add-songs-modal").addEventListener("click", closeAddSongsModal);
    document.getElementById("cancel-clear-btn").addEventListener("click", closeClearQueueModal);
    document.getElementById("confirm-clear-btn").addEventListener("click", confirmClearQueue);
    
    // Search functionality
    document.getElementById("song-search-input").addEventListener("input", handleSongSearch);
    
    // Close modals when clicking outside
    window.addEventListener("click", function(event) {
        const modals = ["add-songs-modal", "clear-queue-modal"];
        modals.forEach(modalId => {
            const modal = document.getElementById(modalId);
            if (event.target === modal) {
                modal.style.display = "none";
            }
        });
    });
}

// Playback controls
async function previousTrack() {
    if (!currentZone) return;
    
    try {
        const response = await fetch(`/zone/${currentZone.name}/prev`, { method: "POST" });
        if (response.ok) {
            currentZone = await response.json();
            renderZoneDetail();
        }
    } catch (error) {
        console.error("Error going to previous track:", error);
    }
}

async function nextTrack() {
    if (!currentZone) return;
    
    try {
        const response = await fetch(`/zone/${currentZone.name}/next`, { method: "POST" });
        if (response.ok) {
            currentZone = await response.json();
            renderZoneDetail();
        }
    } catch (error) {
        console.error("Error going to next track:", error);
    }
}

// Queue management
async function removeFromQueue(trackId) {
    if (!currentZone) return;
    
    try {
        const response = await fetch(`/zone/${currentZone.name}/${trackId}`, { method: "DELETE" });
        if (response.ok) {
            currentZone = await response.json();
            renderZoneDetail();
        }
    } catch (error) {
        console.error("Error removing track from queue:", error);
    }
}

async function clearQueue() {
    if (!currentZone) return;
    
    try {
        const response = await fetch(`/zone/${currentZone.name}/queue/clear`, { method: "DELETE" });
        if (response.ok) {
            currentZone = await response.json();
            renderZoneDetail();
        }
    } catch (error) {
        console.error("Error clearing queue:", error);
    }
}

// Add songs modal
function openAddSongsModal() {
    document.getElementById("add-songs-modal").style.display = "flex";
    renderAvailableSongs();
}

function closeAddSongsModal() {
    document.getElementById("add-songs-modal").style.display = "none";
    document.getElementById("song-search-input").value = "";
}

function renderAvailableSongs(searchTerm = "") {
    const container = document.getElementById("available-songs");
    
    let filteredSongs = availableSongs;
    if (searchTerm) {
        filteredSongs = availableSongs.filter(song => 
            song.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            song.artist.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }
    
    if (filteredSongs.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="material-symbols-outlined">search_off</div>
                <h3>No songs found</h3>
                <p>Try adjusting your search terms.</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = filteredSongs.map(song => `
        <div class="available-song-item">
            <div class="available-song-image">
                <img src="${song.coverPath ?? '/images/daydreams.jpg'}" alt="Song" onerror="this.src='/images/daydreams.jpg';">
            </div>
            <div class="available-song-info">
                <div class="available-song-title">${escapeHtml(song.name)}</div>
                <div class="available-song-artist">${escapeHtml(song.artist)}</div>
            </div>
            <button class="add-song-btn" onclick="addToQueue('${song.id}')">Add</button>
        </div>
    `).join('');
}

function handleSongSearch(event) {
    const searchTerm = event.target.value;
    renderAvailableSongs(searchTerm);
}

async function addToQueue(trackId) {
    if (!currentZone) return;
    
    try {
        const response = await fetch(`/zone/${currentZone.name}/${trackId}`, { method: "PUT" });
        if (response.ok) {
            currentZone = await response.json();
            renderZoneDetail();
            // Show feedback that song was added
            // const button = event.target;
            // const originalText = button.textContent;
            // button.textContent = "Added!";
            // button.disabled = true;
            // setTimeout(() => {
            //     button.textContent = originalText;
            //     button.disabled = false;
            // }, 1000);
        }
    } catch (error) {
        console.error("Error adding track to queue:", error);
    }
}

// Clear queue modal
function openClearQueueModal() {
    document.getElementById("clear-queue-modal").style.display = "flex";
}

function closeClearQueueModal() {
    document.getElementById("clear-queue-modal").style.display = "none";
}

function confirmClearQueue() {
    clearQueue();
    closeClearQueueModal();
}

// Drag and drop functionality
function setupDragAndDrop() {
    const queueItems = document.querySelectorAll(".queue-item");
    
    queueItems.forEach(item => {
        item.addEventListener("dragstart", handleDragStart);
        item.addEventListener("dragover", handleDragOver);
        item.addEventListener("drop", handleDrop);
        item.addEventListener("dragend", handleDragEnd);
    });
}

let draggedElement = null;

function handleDragStart(e) {
    draggedElement = e.target;
    e.target.classList.add("dragging");
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/html", e.target.outerHTML);
}

function handleDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    
    const afterElement = getDragAfterElement(e.target.closest(".queue-list"), e.clientY);
    const dragItem = document.querySelector(".dragging");
    
    if (afterElement == null) {
        e.target.closest(".queue-list").appendChild(dragItem);
    } else {
        e.target.closest(".queue-list").insertBefore(dragItem, afterElement);
    }
}

function handleDrop(e) {
    e.preventDefault();
    
    if (draggedElement) {
        const trackId = draggedElement.dataset.trackId;
        const newIndex = Array.from(draggedElement.parentNode.children).indexOf(draggedElement);
        
        // Update queue order on server
        moveInQueue(trackId, newIndex);
    }
}

function handleDragEnd(e) {
    e.target.classList.remove("dragging");
    draggedElement = null;
}

function getDragAfterElement(container, y) {
    const draggableElements = [...container.querySelectorAll(".queue-item:not(.dragging)")];
    
    return draggableElements.reduce((closest, child) => {
        const box = child.getBoundingClientRect();
        const offset = y - box.top - box.height / 2;
        
        if (offset < 0 && offset > closest.offset) {
            return { offset: offset, element: child };
        } else {
            return closest;
        }
    }, { offset: Number.NEGATIVE_INFINITY }).element;
}

async function moveInQueue(trackId, toIndex) {
    if (!currentZone) return;
    
    try {
        const response = await fetch(`/zone/${currentZone.name}/move`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ trackId, toIndex })
        });
        
        if (response.ok) {
            currentZone = await response.json();
            renderQueue(); // Re-render to show correct positions
        }
    } catch (error) {
        console.error("Error moving track in queue:", error);
        renderQueue(); // Re-render to revert changes
    }
}

// Utility functions
function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
}

// Main initialization function
function loadZoneScript() {
    initZones();
}

// Cleanup when leaving zones page
window.addEventListener("hashchange", () => {
    if (!window.location.hash.includes("zones")) {
        stopProgressUpdates();
    }
});