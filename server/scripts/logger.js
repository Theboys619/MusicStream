import express from "express";
import cors from "cors";
import multer from "multer";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

if (!fs.existsSync(path.join(process.cwd(), "server", "logs"))) {
    fs.mkdirSync(path.join(process.cwd(), "server", "logs"));
}

const logFile = path.join(process.cwd(), "server", "logs", "access.log");

export default function logRequest(req, res, next) {
  const logEntry = `[${new Date().toISOString()}] ${req.method} ${req.url} ${res.statusCode}\n`;
  fs.appendFileSync(logFile, logEntry);
  console.log(logEntry.trim());
  next();
}

export function log(message) {
  const logEntry = `[${new Date().toISOString()}] ${message}\n`;
  fs.appendFileSync(logFile, logEntry);
  console.log(logEntry.trim());
}

export function error(message) {
  const logEntry = `[${new Date().toISOString()}] ERROR: ${message}\n`;
  fs.appendFileSync(logFile, logEntry);
  console.error(logEntry.trim());
}