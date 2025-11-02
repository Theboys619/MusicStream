import { path, fs, fileURLToPath } from "./utils.js";
import { log, error } from "./logger.js";

import Throttle from "throttle";
import { PassThrough } from "stream";
import { upload } from "./storage.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// For music file storage
function generateUUID() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        const r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
}

// For listener IDs
function generateID() {
    return Math.random().toString(36).substring(2, 9);
}

const musicFileJson = path.join(process.cwd(), "server", "data", "music.json");
const playlistFileJson = path.join(process.cwd(), "server", "data", "playlists.json");
const zonesFileJson = path.join(process.cwd(), "server", "data", "zones.json");

const musicData = fs.existsSync(musicFileJson) ? JSON.parse(fs.readFileSync(musicFileJson, "utf-8")) : [];
const playlistData = fs.existsSync(playlistFileJson) ? JSON.parse(fs.readFileSync(playlistFileJson, "utf-8")) : [];
const zonesData = fs.existsSync(zonesFileJson) ? JSON.parse(fs.readFileSync(zonesFileJson, "utf-8")) : [];
/**
 * @typedef {Object} MusicInfo
 * @property {string} id
 * @property {string} uploadDate
 * @property {string} filename
 * @property {string} originalname
 * @property {string} name
 * @property {string} label
 * @property {string} artist
 * @property {string} mimetype
 * @property {number} size
 * @property {number} bitrate
 * @property {number} duration
 */

function saveMusicData(data) {
    fs.writeFile(musicFileJson, JSON.stringify(data, null, 2), {
        encoding: "utf-8"
    }, (err) => {
        if (err) {
            error(`Error saving music data: ${err}`);
        }
    });
}

function savePlaylistData(data) {
    fs.writeFile(playlistFileJson, JSON.stringify(data, null, 2), {
        encoding: "utf-8"
    }, (err) => {
        if (err) {
            error(`Error saving playlist data: ${err}`);
        }
    });
}
function saveZonesData(data) {
    fs.writeFile(zonesFileJson, JSON.stringify(data, null, 2), {
        encoding: "utf-8"
    }, (err) => {
        if (err) {
            error(`Error saving zones data: ${err}`);
        }
    });
}

export class Zone {
    constructor(name, display, queue = []) {
        this.name = name;
        this.display = display ?? "Unknown Zone";

        /**
         * @type {MusicInfo[]}
         */
        this.queue = queue ?? [];
    }

    isQueued(trackId) {
        return this.queue.includes(trackId);
    }

    addToQueue(trackId) {
        this.queue.push(trackId);
        log(`Added track ${trackId} to zone ${this.name} queue`);
    }

    removeFromQueue(trackId) {
        this.queue = this.queue.filter(id => id !== trackId);
        log(`Removed track ${trackId} from zone ${this.name} queue`);
    }

    clearQueue() {
        this.queue = [];
        log(`Cleared queue for zone ${this.name}`);
    }

    toJSON() {
        return {
            name: this.name,
            display: this.display,
            queue: this.queue,
        };
    }
}

export class Playlist {
    constructor(id, name) {
        this.id = id;
        this.name = name;

        /**
         * @type {string[]}
         */
        this.tracks = [];
    }

    setTracks(tracks) {
        this.tracks = tracks;
    }

    getTracks() {
        return this.tracks;
    }

    getName() {
        return this.name;
    }

    hasTrack(id) {
        return this.tracks.includes(id);
    }

    addTrack(id) {
        if (!this.hasTrack(id)) {
            this.tracks.push(id);
            log(`Added track ${id} to playlist ${this.name}`);
        } else {
            log(`Track ${id} already in playlist ${this.name}`);
        }
    }

    removeTrack(id) {
        if (this.hasTrack(id)) {
            this.tracks = this.tracks.filter(trackId => trackId !== id);
            log(`Removed track ${id} from playlist ${this.name}`);
        } else {
            log(`Track ${id} not found in playlist ${this.name}`);
        }
    }

    toJSON() {
        return {
            id: this.id,
            name: this.name,
            tracks: this.tracks
        };
    }
}

export class JimmyTunes {
    constructor() {
        this.playlistData = playlistData;
        this.musicData = musicData;
        this.zoneData = zonesData;

        /**
         * @type {Zone[]}
         */
        this.zones = [];
        /**
         * @type {Playlist[]}
         */
        this.playlists = [];

        this.load();
    }

    load() {
        this.loadZones();
        this.loadPlaylists();
    }

    loadZones() {
        this.zoneData.forEach(zoneInfo => {
            const zone = new Zone(zoneInfo.name, zoneInfo.display, zoneInfo.queue);
            this.zones.push(zone);
        });
    }

    loadPlaylists() {
        this.playlistData.forEach(playlistInfo => {
            const playlist = new Playlist(playlistInfo.id, playlistInfo.name);
            playlist.setTracks(playlistInfo.tracks);
            this.playlists.push(playlist);
        });
    }

    updateZones() {
        const data = [];
        this.zones.forEach(zone => {
            data.push({
                name: zone.name,
                display: zone.display,
                queue: zone.queue
            });
        });
        this.zoneData = data;
        saveZonesData(this.zoneData);
    }

    updatePlaylists() {
        const data = [];
        this.playlists.forEach(playlist => {
            data.push({
                id: playlist.id,
                name: playlist.getName(),
                tracks: playlist.getTracks()
            });
        });
        this.playlistData = data;
        savePlaylistData(this.playlistData);
    }

    createPlaylist(name) {
        const id = generateUUID();
        const playlist = new Playlist(id, name);
        this.playlists.push(playlist);
        this.updatePlaylists();
        log(`Created playlist: ${name} (ID: ${id})`);
        return playlist;
    }

    deletePlaylist(id) {
        const index = this.playlists.findIndex(playlist => playlist.id === id);
        if (index !== -1) {
            this.playlists.splice(index, 1);
            this.updatePlaylists();
            log(`Deleted playlist: ${id}`);
        } else {
            log(`Playlist not found: ${id}`);
        }
    }

    /**
     * Returns an array of zones
     * @returns {Zone[]}
     */
    getZones() {
        return this.zones;
    }

    /**
     * 
     * @param {string} name Zone name
     * @returns {Zone}
     */
    getZone(name) {
        return this.zones.find(zone => zone.name === name);
    }

    getZoneNames() {
        return this.zones.map(zone => zone.name);
    }

    save() {
        this.updatePlaylists();
        this.updateZones();
    }

    hasMusic(id) {
        return this.musicData.some(music => music.id === id);
    }

    addMusic(musicInfo) {
        const id = generateUUID();
        const newMusic = {
            id,
            uploadDate: new Date().toISOString(),
            ...musicInfo
        };
        this.musicData.push(newMusic);
        saveMusicData(this.musicData);
        log(`Added music: ${musicInfo.name} by ${musicInfo.artist} (ID: ${id})`);
        return newMusic;
    }

    removeMusic(id) {
        const index = this.musicData.findIndex(music => music.id === id);
        if (index !== -1) {
            const removedMusic = this.musicData.splice(index, 1)[0];
            saveMusicData(this.musicData);
            log(`Removed music: ${removedMusic.name} by ${removedMusic.artist} (ID: ${id})`);
            return true;
        } else {
            log(`Music with ID ${id} not found.`);
            return false;
        }
    }

    getMusic(id) {
        return this.musicData.find(music => music.id === id);
    }

    getMusicData() {
        return this.musicData;
    }

    getPlaylists() {
        return this.playlists;
    }

    /**
     * 
     * @param {string} id Playlist id
     * @returns {Playlist}
     */
    getPlaylistById(id) {
        return this.playlists.find(playlist => playlist.id === id);
    }

    /**
     * 
     * @param {string} id Playlist name
     * @returns {Playlist}
     */
    getPlaylistByName(name) {
        return this.playlists.find(playlist => playlist.name === name);
    }

    getPlaylistsByTrackId(trackId) {
        return this.playlists.filter(playlist => playlist.hasTrack(trackId));
    }

    /**
     * 
     * @param {string} id Playlist id
     * @returns {Playlist}
     */
    getPlaylist(id) {
        return this.getPlaylistById(id);
    }

    hasPlaylist(id) {
        return this.playlists.some(playlist => playlist.id === id);
    }
}

export const jimmyTunes = new JimmyTunes();

export class Player {
    constructor(zone = "default") {
        this.currentTrack = null;
        this.isPlaying = false;
        this.stream = null;
        this.throttled = null;
        this.listeners = new Map();

        this.zone = jimmyTunes.getZone(zone);

        this.playbackStart = Date.now();
        this.duration = 0;

        this.setup();
    }

    setup() {
        log(`Player initialized for zone: ${this.zone.name}`);
        if (this.zone.queue.length > 0) {
            this.nextTrack();
        }
    }

    moveTrackInQueue(trackId, newIndex) {
        const currentIndex = this.zone.queue.indexOf(trackId);
        if (currentIndex === -1) {
            log(`Track ID ${trackId} not found in zone ${this.zone.name} queue.`);
            return;
        }
        if (newIndex < 0 || newIndex >= this.zone.queue.length) {
            log(`Invalid new index ${newIndex} for track ID ${trackId} in zone ${this.zone.name} queue.`);
            return;
        }
        if (currentIndex === newIndex) {
            log(`Track ID ${trackId} is already at index ${newIndex} in zone ${this.zone.name} queue.`);
            return;
        }
        this.zone.queue.splice(currentIndex, 1);
        this.zone.queue.splice(newIndex, 0, trackId);
        log(`Moved track ID ${trackId} in zone ${this.zone.name} queue to position ${newIndex}.`);
    }

    removeFromQueue(trackId) {
        this.zone.removeFromQueue(trackId);
    }

    clearQueue() {
        this.zone.clearQueue();

        this.stop();
    }

    addToQueue(trackId) {
        this.zone.addToQueue(trackId);
    }

    queueTracks(tracks) {
        tracks.forEach(trackId => {
            if (this.zone.isQueued(trackId)) return;
            this.zone.addToQueue(trackId);
        });
    }

    queuePlaylist(playlistId) {
        const playlist = jimmyTunes.getPlaylist(playlistId);
        if (playlist) {
            this.queueTracks(playlist.getTracks());
        }
    }

    dequeuePlaylist(playlistId) {
        const playlist = jimmyTunes.getPlaylist(playlistId);
        if (playlist) {
            playlist.getTracks().forEach(trackId => {
                if (!this.zone.isQueued(trackId)) return;
                this.zone.removeFromQueue(trackId);
            });
        }
    }

    queueNext(trackId) {
        if (this.zone.isQueued(trackId)) {
            this.removeFromQueue(trackId);
        }
        if (this.zone.queue.length === 0) {
            this.zone.addToQueue(trackId);
            log(`Queued track ID ${trackId} at end of zone ${this.zone.name} queue`);
            return;
        }
        this.zone.queue.splice(0, 0, trackId);
        log(`Queued track ID ${trackId} next in zone ${this.zone.name}`);
    }

    nextTrack() {
        if (this.zone.queue.length === 0) {
            log(`Zone ${this.zone.name} queue is empty.`);
            this.stop();
            return null;
        }
        
        if (this.throttled) {
            this.throttled.destroy();
            this.throttled = null;
        }

        if (this.stream) {
            // this.stream.unpipe();
            this.stream.destroy();
            this.stream = null;
        }

        const nextTrackId = this.zone.queue.shift();
        this.zone.queue.push(nextTrackId);

        this.currentTrack = jimmyTunes.musicData.find(music => music.id === nextTrackId);
        log(`Switching to track ID ${nextTrackId} in zone ${this.zone.name}`);

        this.isPlaying = false;
        this.play();

        return this.currentTrack;
    }

    previousTrack() {
        if (this.zone.queue.length === 0) {
            log(`Zone ${this.zone.name} queue is empty.`);
            this.stop();
            return null;
        }

        if (this.throttled) {
            this.throttled.destroy();
            this.throttled = null;
        }

        if (this.stream) {
            // this.stream.unpipe();
            this.stream.destroy();
            this.stream = null;
        }

        let prevTrackId = null;
        if (this.zone.queue.length < 2) {
            prevTrackId = this.zone.queue.pop();
            this.zone.queue.unshift(prevTrackId);
        } else {
            const next = this.zone.queue.pop();
            const prev = this.zone.queue.pop();
            this.zone.queue.unshift(next);
            this.zone.queue.push(prev);
            prevTrackId = prev;
        }

        this.currentTrack = jimmyTunes.musicData.find(music => music.id === prevTrackId);
        log(`Switching to track ID ${prevTrackId} in zone ${this.zone.name}`);

        this.isPlaying = false;
        this.play();

        return this.currentTrack;
    }

    stop() {
        if (this.isPlaying) {
            this.isPlaying = false;
            if (this.throttled) {
                this.throttled.destroy();
                this.throttled = null;
            }
            if (this.stream) {
                this.stream.destroy();
                this.stream = null;
            }
            this.currentTrack = null;
            this.duration = 0;
            this.playbackStart = Date.now();
            log(`Stopped playback for zone ${this.zone.name}`);
        }

        setTimeout(() => {
            if (this.zone.queue.length > 0) {
                return this.nextTrack();
            }
            this.play();
        }, 5000);
    }

    play() {
        if (!this.currentTrack) {
            // log(`No current track to play in zone ${this.zone.name}. Retrying in 5 seconds.`);
            setTimeout(() => {
                if (this.zone.queue.length > 0) {
                    return this.nextTrack();
                }
                this.play();
            }, 5000);
            return;
        }
        if (this.isPlaying || !this.currentTrack) {
            return;
        }

        const stream = fs.createReadStream(path.join(process.cwd(), "server", "music", this.currentTrack.filename));
        const throttled = new Throttle(this.currentTrack.bitrate / 8);
        stream.pipe(throttled);

        this.playbackStart = Date.now();
        this.duration = this.currentTrack.duration * 1000;

        this.stream = stream;
        this.throttled = throttled;
        this.stream.on("error", (err) => {
            log(`Error occurred while streaming: ${err}`);
            this.isPlaying = false;
        });
        throttled.on("data", (chunk) => {
            for (const [, listenerStream] of this.listeners) {
                listenerStream.write(chunk);
            }
        });
        throttled.on("end", () => {
            if (!this.currentTrack) return;
            log(`Finished playing: ${this.currentTrack.name} in zone ${this.zone.name}`);
            this.isPlaying = false;
            this.nextTrack();
        });

        this.isPlaying = true;
        log(`Playing track ID ${this.currentTrack.id} in zone ${this.zone.name}`);
    }

    getElapsedTime() {
        if (!this.isPlaying) return 0;
        return Date.now() - this.playbackStart;
    }

    getDuration() {
        if (!this.currentTrack) return 0;
        return this.duration;
    }

    getRemainingTime() {
        return this.getDuration() - this.getElapsedTime();
    }

    unlisten(id) {
        if (this.listeners.has(id)) {
            this.listeners.get(id).end();
            this.listeners.delete(id);
            log(`Listener ${id} disconnected. Total listeners: ${this.listeners.size}`);
        }
    }

    listen(res) {
        const id = generateID();
        const stream = new PassThrough();
        this.listeners.set(id, stream);
        res.setHeader("Content-Type", this.currentTrack?.mimetype ?? "audio/mpeg");
        res.setHeader("Transfer-Encoding", "chunked");
        stream.pipe(res);
        res.on("close", () => {
            this.unlisten(id);
        });
        log(`Listener ${id} connected. Total listeners: ${this.listeners.size}`);
        return { id, stream };
    }

    toJSON() {
        return {
            name: this.zone.name,
            zone: this.zone.name,
            display: this.zone?.display ?? this.zone.name,
            currentTrack: this.currentTrack ?? {},
            isPlaying: this.isPlaying,
            queue: this.zone.queue,
            elapsedTime: this.getElapsedTime(),
            duration: this.getDuration(),
            remainingTime: this.getRemainingTime(),
            totalListeners: this.listeners.size
        };
    }
}

class PlayersList {
    constructor() {
        this.players = new Map();
    }

    has(zone) {
        return this.players.has(zone);
    }

    /**
     * 
     * @param {string} zone Zone name
     * @returns {Player}
     */
    get(zone) {
        return this.players.get(zone);
    }

    set(zone, player) {
        this.players.set(zone, player);
    }

    getPlayers() {
        const playersArray = [];
        for (const [zone, player] of this.players) {
            playersArray.push(player.toJSON());
        }
        return playersArray;
    }
}

export const players = new PlayersList();

function populatePlayers() {
    const zoneNames = jimmyTunes.getZoneNames();
    zoneNames.forEach(zoneName => {
        const player = new Player(zoneName);
        players.set(zoneName, player);
        player.play();
    });
}
populatePlayers();

setInterval(() => {
    jimmyTunes.save();
}, 30000);