// An isolated development cluster; never modifies the system PostgreSQL service.
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const root = fileURLToPath(new URL("../", import.meta.url));
const local = path.join(root, ".local", "postgres");
const data = path.join(local, "data");
const stateFile = path.join(local, "connection.json");
const extension = process.platform === "win32" ? ".exe" : "";

function findBin() {
  const candidates = [process.env.PG_BIN, ...(process.env.PATH ?? "").split(path.delimiter)];
  if (process.platform === "win32") {
    const installations = path.join(process.env.ProgramFiles ?? "C:/Program Files", "PostgreSQL");
    if (existsSync(installations)) {
      for (const version of readdirSync(installations).sort((a, b) =>
        b.localeCompare(a, undefined, { numeric: true }),
      )) {
        candidates.push(path.join(installations, version, "bin"));
      }
    }
  }
  const bin = candidates.find(
    (candidate) => candidate && existsSync(path.join(candidate, `initdb${extension}`)),
  );
  if (!bin)
    throw new Error(
      "Install PostgreSQL and set PG_BIN to its bin directory, then run npm run db:local again.",
    );
  return bin;
}

function run(bin, command, args, quiet = false) {
  const result = spawnSync(path.join(bin, command + extension), args, {
    cwd: root,
    windowsHide: true,
    stdio: quiet ? "ignore" : "inherit",
  });
  if (result.error) throw result.error;
  if (!quiet && result.status !== 0) throw new Error(`${command} failed (${result.status}).`);
  return result.status;
}

async function canConnect(state) {
  const client = new pg.Client({
    host: "127.0.0.1",
    port: state.port,
    user: state.user,
    password: state.password,
    database: "postgres",
    connectionTimeoutMillis: 5000,
  });
  try {
    await client.connect();
    return true;
  } catch (error) {
    if (error.code === "ECONNREFUSED") return false;
    throw error;
  } finally {
    await client.end();
  }
}

async function main() {
  mkdirSync(local, { recursive: true });
  let state = existsSync(stateFile) ? JSON.parse(readFileSync(stateFile, "utf8")) : null;
  if (process.argv.includes("stop")) {
    if (state && (await canConnect(state))) {
      run(state.bin, "pg_ctl", ["-D", data, "-m", "fast", "-w", "stop"]);
    }
    return;
  }

  if (!state) {
    const bin = findBin();
    if (existsSync(path.join(data, "PG_VERSION")))
      throw new Error(
        "Local cluster exists without connection.json; restore its credentials before continuing.",
      );
    const port = Number(process.env.LOCAL_DB_PORT ?? 55432);
    if (!Number.isInteger(port) || port < 1024 || port > 65535)
      throw new Error("LOCAL_DB_PORT must be an integer between 1024 and 65535.");
    state = { bin, port, user: "shop_dev", password: randomBytes(32).toString("hex") };
    const passwordFile = path.join(local, "init-password");
    writeFileSync(passwordFile, state.password, { mode: 0o600 });
    try {
      run(bin, "initdb", [
        "-D",
        data,
        "-U",
        state.user,
        "--encoding=UTF8",
        "--locale=C",
        "--auth=scram-sha-256",
        `--pwfile=${passwordFile}`,
      ]);
    } finally {
      rmSync(passwordFile, { force: true });
    }
    writeFileSync(stateFile, JSON.stringify(state, null, 2), { mode: 0o600 });
  }

  if (!(await canConnect(state))) {
    run(state.bin, "pg_ctl", [
      "-D",
      data,
      "-l",
      path.join(local, "server.log"),
      "-o",
      `-h 127.0.0.1 -p ${state.port}`,
      "-w",
      "start",
    ]);
  }

  const connection = {
    host: "127.0.0.1",
    port: state.port,
    user: state.user,
    password: state.password,
    connectionTimeoutMillis: 5000,
  };
  const client = new pg.Client({ ...connection, database: "postgres" });
  await client.connect();
  try {
    for (const database of ["industrial_shop", "industrial_shop_test"]) {
      const exists = await client.query("select 1 from pg_database where datname = $1", [database]);
      if (!exists.rowCount) await client.query(`CREATE DATABASE "${database}"`);
    }
  } finally {
    await client.end();
  }

  const envFile = path.join(root, ".env");
  let env = existsSync(envFile) ? readFileSync(envFile, "utf8") : "";
  const backup = path.join(root, ".env.before-local-db");
  if (env && !existsSync(backup)) writeFileSync(backup, env, { mode: 0o600 });
  const values = {
    DATABASE_URL: `postgresql://${state.user}:${state.password}@127.0.0.1:${state.port}/industrial_shop`,
  };
  if (!/^BETTER_AUTH_SECRET=.+/m.test(env) || env.includes("generate-with-openssl-rand-base64-32")) {
    values.BETTER_AUTH_SECRET = randomBytes(32).toString("hex");
  }
  for (const key of ["BETTER_AUTH_URL", "NEXT_PUBLIC_SITE_URL"]) {
    if (!new RegExp(`^${key}=.+`, "m").test(env)) values[key] = "http://localhost:3000";
  }
  for (const [key, value] of Object.entries(values)) {
    const line = new RegExp(`^${key}=.*$`, "m");
    env = line.test(env) ? env.replace(line, `${key}=${value}`) : `${env.trimEnd()}\n${key}=${value}\n`;
  }
  writeFileSync(envFile, env.trimStart(), { mode: 0o600 });
  console.log(
    `Local PostgreSQL ready at 127.0.0.1:${state.port}. Credentials saved to .env (previous values in .env.before-local-db).`,
  );
  console.log("Next: npm run db:migrate, npm run db:seed, npm run db:verify, npm run dev");
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
