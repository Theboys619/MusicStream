import { express, cors, path, fileURLToPath } from "./server/scripts/utils.js";

import logRequest, { error, log } from "./server/scripts/logger.js";

import { jimmyTunes, players } from "./server/scripts/jimmytunes.js";
import { upload } from "./server/scripts/storage.js";

import ffmpeg from "fluent-ffmpeg";
const ffprobe = ffmpeg.ffprobe;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(logRequest);
app.use("/", express.static("client/public"));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "client", "views", "index.html"));
});

app.use("/views", express.static(path.join(__dirname, "client", "views")));

app.get("/zones", (req, res) => {
    res.json(players.getPlayers());
});

app.get("/music", (req, res) => {
    res.json(jimmyTunes.getMusicData());
});

app.get("/playlists", (req, res) => {
    res.json(jimmyTunes.getPlaylists());
});

app.get("/zone/:zone", (req, res) => {
    const zone = req.params.zone;
    if (players.has(zone)) {
        const player = players.get(zone);
        res.json(player.toJSON());
    }
});

app.get("/zone/:zone/stream", (req, res) => {
    const zone = req.params.zone;
    if (players.has(zone)) {
        const player = players.get(zone);
        player.listen(res);
    } else {
        res.status(404).send("Zone not found");
    }
});

app.put("/zone/:zone/:trackId", (req, res) => {
    const zone = req.params.zone;
    const trackId = req.params.trackId;

    if (players.has(zone)) {
        const player = players.get(zone);
        player.queueNext(trackId);
        jimmyTunes.save();
        res.json(player.toJSON());
    } else {
        res.status(404).send("Zone not found");
    }
});

app.post("/zone/:zone/next", (req, res) => {
    const zone = req.params.zone;
    if (players.has(zone)) {
        const player = players.get(zone);
        player.nextTrack();
        res.json(player.toJSON());
    } else {
        res.status(404).send("Zone not found");
    }
});

app.post("/zone/:zone/prev", (req, res) => {
    const zone = req.params.zone;
    if (players.has(zone)) {
        const player = players.get(zone);
        player.previousTrack();
        res.json(player.toJSON());
    } else {
        res.status(404).send("Zone not found");
    }
});

app.delete("/zone/:zone/:trackId", (req, res) => {
    const zone = req.params.zone;
    const trackId = req.params.trackId;

    if (players.has(zone)) {
        const player = players.get(zone);
        player.removeFromQueue(trackId);
        jimmyTunes.save();
        res.json(player.toJSON());
    } else {
        res.status(404).send("Zone not found");
    }
});

app.delete("/zone/:zone/queue/clear", (req, res) => {
    const zone = req.params.zone;
    if (players.has(zone)) {
        const player = players.get(zone);
        player.clearQueue();
        jimmyTunes.save();
        res.json(player.toJSON());
    } else {
        res.status(404).send("Zone not found");
    }
});

app.post("/zone/:zone/move", express.json(), (req, res) => {
    const zone = req.params.zone;
    const { trackId, toIndex } = req.body;

    if (players.has(zone)) {
        const player = players.get(zone);
        player.moveTrackInQueue(trackId, toIndex);
        jimmyTunes.save();
        res.json(player.toJSON());
    } else {
        res.status(404).send("Zone not found");
    }
});

app.put("/zone/:zone/playlist/:pid", (req, res) => {
    const zone = req.params.zone;
    const pid = req.params.pid;
    if (players.has(zone)) {
        const player = players.get(zone);
        player.queuePlaylist(pid);
        jimmyTunes.save();
        res.json(player.toJSON());
    } else {
        res.status(404).send("Zone not found");
    }
});

app.delete("/zone/:zone/playlist/:pid", (req, res) => {
    const zone = req.params.zone;
    const pid = req.params.pid;
    if (players.has(zone)) {
        const player = players.get(zone);
        player.dequeuePlaylist(pid);
        jimmyTunes.save();
        res.json(player.toJSON());
    } else {
        res.status(404).send("Zone not found");
    }
});

app.get("/playlist/:pid", (req, res) => {
    const pid = req.params.pid;
    if (jimmyTunes.hasPlaylist(pid)) {
        const playlist = jimmyTunes.getPlaylist(pid);
        res.json(playlist.toJSON());
    } else {
        res.status(404).send("Playlist not found");
    }
});

app.post("/playlist/create/:name", (req, res) => {
    const name = req.params.name;
    const playlist = jimmyTunes.createPlaylist(name);
    res.json(playlist.toJSON());
});

app.put("/playlist/:pid/add/:trackId", (req, res) => {
    const pid = req.params.pid;
    const trackId = req.params.trackId;
    if (jimmyTunes.hasPlaylist(pid)) {
        const playlist = jimmyTunes.getPlaylist(pid);
        playlist.addTrack(trackId);
        jimmyTunes.save();
        res.json(playlist.toJSON());
    } else {
        res.status(404).send("Playlist not found");
    }
});

app.delete("/playlist/:pid", (req, res) => {
    const pid = req.params.pid;
    if (jimmyTunes.hasPlaylist(pid)) {
        jimmyTunes.deletePlaylist(pid);
        res.json({ message: "Playlist deleted" });
        jimmyTunes.save();
    } else {
        res.status(404).send("Playlist not found");
    }
});

app.put("/playlist/:pid", express.json(), (req, res) => {
    const pid = req.params.pid;
    const updates = req.body;

    if (jimmyTunes.hasPlaylist(pid)) {
        const playlist = jimmyTunes.getPlaylist(pid);
        playlist.setTracks(updates?.tracks ?? playlist.tracks);
        jimmyTunes.save();
        res.json(playlist.toJSON());
    } else {
        res.status(404).send("Playlist not found");
    }
});

app.delete("/playlist/:pid/remove/:trackId", (req, res) => {
    const pid = req.params.pid;
    const trackId = req.params.trackId;
    if (jimmyTunes.hasPlaylist(pid)) {
        const playlist = jimmyTunes.getPlaylist(pid);
        playlist.removeTrack(trackId);
        jimmyTunes.save();
        res.json(playlist.toJSON());
    } else {
        res.status(404).send("Playlist not found");
    }
});

app.post("/upload", upload.single("music"), (req, res) => {
    ffprobe(req.file.path, (err, metadata) => {
        if (err) {
            error(`FFprobe error: ${err}`);
            return res.status(500).send("Error processing uploaded file");
        }

        const file = req.file;
        const newFileName = file.filename;
        
        const data = {
            originalname: file.originalname,
            filename: newFileName,
            artist: req.body.artist,
            name: req.body.name,
            label: req.body.label,
            mimetype: file.mimetype ?? "audio/mpeg",
            size: file.size,
            bitrate: metadata?.format?.bit_rate ?? 128000,
            duration: metadata?.format?.duration ?? 0,
        };

        jimmyTunes.addMusic(data);

        res.redirect("/#home");
    });
});

app.use((req, res) => {
    res.status(404).send("Endpoint not found");
});

app.listen(PORT, () => {
    log(`Server is running on http://localhost:${PORT}`);
});