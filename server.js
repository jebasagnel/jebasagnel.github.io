import express from "express";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = "0.0.0.0";

const RESUME_DIRS = [
  path.join(__dirname, "New Resume Box"),
  path.join(__dirname, "resume"),
];

async function findLatestResume() {
  const candidates = [];

  for (const dir of RESUME_DIRS) {
    let entries = [];
    try {
      entries = await fs.readdir(dir, { withFileTypes: true });
    } catch {
      continue;
    }

    for (const entry of entries) {
      if (!entry.isFile() || !entry.name.toLowerCase().endsWith(".pdf")) {
        continue;
      }
      const fullPath = path.join(dir, entry.name);
      // Verify resolved path stays strictly inside the allowed resume folder
      const resolved = path.resolve(fullPath);
      if (!resolved.startsWith(path.resolve(dir) + path.sep)) {
        continue;
      }
      try {
        const stats = await fs.stat(resolved);
        const folderName = path.basename(dir);
        candidates.push({
          filename: entry.name,
          fullPath: resolved,
          folder: folderName,
          staticUrl: `./${encodeURIComponent(folderName)}/${encodeURIComponent(entry.name)}`,
          size: stats.size,
          mtimeMs: Math.floor(stats.mtimeMs),
          updatedAt: stats.mtime.toISOString(),
        });
      } catch {
        // Skip unreadable entries
      }
    }
  }

  if (!candidates.length) {
    return null;
  }

  candidates.sort((a, b) => b.mtimeMs - a.mtimeMs);
  return candidates[0];
}

// Serve PDF.js build files cleanly with proper MIME type for ES modules
app.use(
  "/vendor/pdfjs",
  express.static(path.join(__dirname, "node_modules/pdfjs-dist/build"), {
    maxAge: "7d",
    setHeaders: (res, filePath) => {
      if (filePath.endsWith(".mjs")) {
        res.setHeader("Content-Type", "text/javascript; charset=utf-8");
      }
    },
  })
);

// Dynamic résumé discovery API (picks whichever PDF is currently in New Resume Box or resume)
app.get("/api/resume", async (_req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const latest = await findLatestResume();
  if (!latest) {
    res.status(404).json({ found: false, message: "No PDF résumé found in the resume folder." });
    return;
  }

  const version = latest.mtimeMs;
  res.json({
    found: true,
    filename: latest.filename,
    folder: latest.folder,
    url: `/api/resume/file?v=${version}`,
    downloadUrl: `/api/resume/download?v=${version}`,
    staticUrl: latest.staticUrl,
    size: latest.size,
    updatedAt: latest.updatedAt,
  });
});

app.get("/api/resume/file", async (_req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  const latest = await findLatestResume();
  if (!latest) {
    res.status(404).send("No PDF résumé found.");
    return;
  }

  res.setHeader("Content-Type", "application/pdf");
  const safeInlineName = latest.filename.replace(/["\r\n]/g, "");
  res.setHeader("Content-Disposition", `inline; filename="${safeInlineName}"`);
  res.sendFile(latest.fullPath);
});

app.get("/api/resume/download", async (_req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  const latest = await findLatestResume();
  if (!latest) {
    res.status(404).send("No PDF résumé found.");
    return;
  }

  res.download(latest.fullPath, latest.filename);
});

app.use(express.static(__dirname, {
  extensions: ["html"],
  setHeaders: (res, filePath) => {
    if (filePath.endsWith(".mjs")) {
      res.setHeader("Content-Type", "text/javascript; charset=utf-8");
    }
  },
}));

app.get("/", (_req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.listen(PORT, HOST, () => {
  console.log(`Portfolio server running at http://${HOST}:${PORT}`);
});
