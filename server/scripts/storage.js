import { path, fs, fileURLToPath } from "./utils.js";
import { multer } from "./utils.js";

import logRequest, { log, error } from "./logger.js";

import { jimmyTunes } from "./jimmytunes.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(process.cwd(), "server", "music");
    fs.stat(uploadPath, (err, stats) => {
        if (err) {
            if (err.code === "ENOENT") {
                fs.mkdir(uploadPath, { recursive: true }, (err) => {
                    if (err) {
                        error(`Failed to create upload directory: ${err}`);
                        return cb(err);
                    }
                });
            }
        } else {
            cb(null, uploadPath);
        }
    });
  },
  filename: (req, file, cb) => {
    const newFileName = file.originalname + "-" + Date.now() + path.extname(file.originalname);
    cb(null, newFileName);
  }
});

export const upload = multer({ storage });