/**
 * Saves the database as one compressed file, and the uploaded images as another, and deletes backups older
 * than 7 days.
 *
 *   node scripts/backup.mjs [daily|deploy|manual]
 *
 * "daily" is run by the site itself (lib/server/backups.ts), "deploy" by scripts/deploy.sh before each
 * release. Files go to BACKUP_DIR, or else to "backups" next to the project folder, which the web server
 * does not serve. The images are read from MEDIA_DIR, or else from "images" next to the project folder.
 * APP_DIR says where the project folder is, when that is not the current one. How to restore one: docs/30-backups.md.
 */
import { spawn, spawnSync } from "node:child_process";
import { createWriteStream } from "node:fs";
import { chmod, mkdir, mkdtemp, open, readdir, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { createGzip } from "node:zlib";
import nextEnv from "@next/env";

const KEEP_DAYS = 7;
const DAY_MS = 86_400_000;
const FILE_RE = /^insanedev-(daily|deploy|manual)-\d{8}T\d{6}Z\.(sql\.gz|images\.tar)$/;

const quiet = { info: () => {}, error: console.error };
nextEnv.loadEnvConfig(process.cwd(), false, quiet); // the same .env files the site reads

function database() {
  if (process.env.DATABASE_URL) {
    const u = new URL(process.env.DATABASE_URL);
    return {
      host: u.hostname,
      port: u.port || "3306",
      user: decodeURIComponent(u.username),
      password: decodeURIComponent(u.password),
      name: decodeURIComponent(u.pathname.slice(1)),
    };
  }
  const { MYSQL_HOST, MYSQL_PORT, MYSQL_USER, MYSQL_PASSWORD, MYSQL_DATABASE } = process.env;
  if (!MYSQL_USER || !MYSQL_DATABASE) throw new Error("The database is not set up (DATABASE_URL or MYSQL_* in .env).");
  return { host: MYSQL_HOST || "127.0.0.1", port: MYSQL_PORT || "3306", user: MYSQL_USER, password: MYSQL_PASSWORD ?? "", name: MYSQL_DATABASE };
}

/** MariaDB's dump program if it is there, otherwise MySQL's, with the options it needs. */
function dumpProgram() {
  for (const name of ["mariadb-dump", "mysqldump"]) {
    const help = spawnSync(name, ["--help"], { encoding: "utf8", maxBuffer: 10 * 1024 * 1024 });
    if (help.error) continue;
    // MySQL 8's program asks for statistics that MariaDB servers do not have.
    return { name, extra: help.stdout.includes("column-statistics") ? ["--column-statistics=0"] : [] };
  }
  throw new Error("Neither mariadb-dump nor mysqldump is installed.");
}

async function dump(db, target, secretsFile) {
  const { name, extra } = dumpProgram();
  const quote = (v) => `"${v.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
  // The password goes in a private file: on the command line every user of the server could see it.
  await writeFile(secretsFile, `[client]\nhost=${quote(db.host)}\nport=${db.port}\nuser=${quote(db.user)}\npassword=${quote(db.password)}\n`, { mode: 0o600 });

  const child = spawn(name, [`--defaults-extra-file=${secretsFile}`, "--single-transaction", "--quick", "--hex-blob", "--no-tablespaces", "--default-character-set=utf8mb4", ...extra, db.name], {
    stdio: ["ignore", "pipe", "pipe"],
  });
  let errors = "";
  child.stderr.on("data", (d) => (errors = (errors + d).slice(-2000)));
  const exit = new Promise((resolve, reject) => child.on("error", reject).on("close", resolve));

  let tail = "";
  const watchEnd = new Transform({
    transform(chunk, _enc, cb) {
      tail = (tail + chunk.toString("latin1")).slice(-200);
      cb(null, chunk);
    },
  });
  const [code] = await Promise.all([exit, pipeline(child.stdout, watchEnd, createGzip(), createWriteStream(target, { mode: 0o600 }))]);
  if (code !== 0) throw new Error(`${name} stopped with code ${code}: ${errors.trim()}`);
  if (!tail.includes("Dump completed")) throw new Error(`${name} did not finish the file.`);
}

/** Packs the images folder. False when there is none yet. */
async function packImages(folder, target) {
  if (!(await stat(folder).catch(() => null))?.isDirectory()) return false;
  // Already compressed pictures, so no gzip. Exit code 1 only means a file changed while it was read.
  const tar = spawnSync("tar", ["-cf", target, "--exclude=*.tmp", "-C", folder, "."], { encoding: "utf8" });
  if (tar.error) throw tar.error;
  if (tar.status > 1) throw new Error(`tar stopped with code ${tar.status}: ${tar.stderr.trim()}`);
  await chmod(target, 0o600);
  return true;
}

/** Deletes backups older than KEEP_DAYS. Only files with a backup's name are ever touched. */
async function prune(dir) {
  for (const name of await readdir(dir)) {
    if (!FILE_RE.test(name)) continue;
    const file = path.join(dir, name);
    if (Date.now() - (await stat(file)).mtimeMs > KEEP_DAYS * DAY_MS) await rm(file);
  }
}

async function main() {
  const kind = process.argv[2] ?? "manual";
  if (!["daily", "deploy", "manual"].includes(kind)) throw new Error(`Unknown kind of backup: ${kind}`);
  const beside = path.dirname(path.resolve(process.env.APP_DIR || process.cwd()));
  const dir = path.resolve(process.env.BACKUP_DIR || path.join(beside, "backups"));
  await mkdir(dir, { recursive: true });
  await chmod(dir, 0o700); // the files hold leads and emails

  const work = await mkdtemp(path.join(dir, ".working-"));
  try {
    const partial = path.join(work, "dump.sql.gz");
    await dump(database(), partial, path.join(work, "client.cnf"));
    // After the database, so every image the copy points to is in the pack.
    const pack = path.join(work, "images.tar");
    const hasImages = await packImages(path.resolve(process.env.MEDIA_DIR || path.join(beside, "images")), pack);
    for (const made of hasImages ? [partial, pack] : [partial]) {
      const handle = await open(made, "r+");
      await handle.sync();
      await handle.close();
    }
    const stamp = new Date().toISOString().replace(/\.\d+/, "").replace(/[-:]/g, "");
    const file = path.join(dir, `insanedev-${kind}-${stamp}.sql.gz`);
    if (hasImages) await rename(pack, path.join(dir, `insanedev-${kind}-${stamp}.images.tar`));
    await rename(partial, file);
    console.log(`Backup saved: ${file} (${(await stat(file)).size} bytes)`);
  } finally {
    await rm(work, { recursive: true, force: true });
  }
  await prune(dir); // only reached after a good backup, so a broken one never costs you the old files
}

main().catch((err) => {
  console.error(`Backup failed: ${err.message}`);
  process.exitCode = 1;
});
