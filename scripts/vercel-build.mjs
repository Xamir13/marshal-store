
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  ".."
);

function loadEnvFile(fileName) {
  const filePath = path.join(root, fileName);
  if (!fs.existsSync(filePath)) return;

  const content = fs.readFileSync(filePath, "utf8");

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();

    if (!line || line.startsWith("#")) continue;

    const match = line.match(
      /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/
    );

    if (!match) continue;

    const [, name, rawValue] = match;

    if (process.env[name] !== undefined) continue;

    let value = rawValue.trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    } else {
      value = value.replace(/\s+#.*$/, "").trim();
    }

    process.env[name] = value;
  }
}

// Load environment files. Existing Vercel variables take priority.
loadEnvFile(".env.production.local");
loadEnvFile(".env.local");
loadEnvFile(".env.production");
loadEnvFile(".env");

// PostgreSQL connection configuration.
const directUrl =
  process.env.DATABASE_URL ||
  process.env.POSTGRES_URL_NON_POOLING ||
  process.env.POSTGRES_URL ||
  process.env.PRISMA_DATABASE_URL ||
  process.env.POSTGRES_PRISMA_URL ||
  process.env.DATABASE_URL_POOLED;

if (!directUrl) {
  throw new Error(
    "Database connection is missing. Connect Prisma Postgres to Vercel."
  );
}

if (!/^postgres(?:ql)?:\/\//i.test(directUrl)) {
  throw new Error(
    "DATABASE_URL must be a valid PostgreSQL connection URL."
  );
}

process.env.DATABASE_URL = directUrl;

process.env.DATABASE_URL_POOLED =
  process.env.DATABASE_URL_POOLED ||
  process.env.POSTGRES_PRISMA_URL ||
  directUrl;

// Run a Node.js script.
function runNodeScript(relativePath, args, label) {
  const scriptPath = path.join(root, relativePath);

  if (!fs.existsSync(scriptPath)) {
    throw new Error(
      `${label} was not found: ${relativePath}`
    );
  }

  console.log(`\n> ${label}`);

  const result = spawnSync(
    process.execPath,
    [scriptPath, ...args],
    {
      cwd: root,
      env: process.env,
      stdio: "inherit",
    }
  );

  if (result.error) throw result.error;

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

// 1. Generate Prisma Client.
runNodeScript(
  "node_modules/prisma/build/index.js",
  ["generate"],
  "Generate Prisma Client"
);

// 2. Apply PostgreSQL migrations.
runNodeScript(
  "node_modules/prisma/build/index.js",
  ["migrate", "deploy"],
  "Apply PostgreSQL migrations"
);

// 3. One-time production administrator bootstrap.
// IMPORTANT: Remove BOOTSTRAP_ADMIN_ONCE from Vercel
// immediately after successful administrator creation.
if (
  process.env.BOOTSTRAP_ADMIN_ONCE === "true" &&
  process.env.VERCEL_ENV === "production"
) {
  console.log("\n> One-time admin bootstrap");

  if (
    !process.env.ADMIN_PHONE ||
    !process.env.ADMIN_PASSWORD
  ) {
    throw new Error(
      "ADMIN_PHONE and ADMIN_PASSWORD are required for admin bootstrap."
    );
  }

  const result = spawnSync(
    "bun",
    ["scripts/bootstrap-admin.ts"],
    {
      cwd: root,
      env: process.env,
      stdio: "inherit",
    }
  );

  if (result.error) throw result.error;

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }

  console.log("\nAdmin bootstrap completed successfully.");
}

// 4. Build Next.js.
runNodeScript(
  "node_modules/next/dist/bin/next",
  ["build"],
  "Build Next.js application"
);

// 5. Prepare standalone output.
const standaloneDir = path.join(
  root,
  ".next",
  "standalone"
);

const staticDir = path.join(
  root,
  ".next",
  "static"
);

const publicDir = path.join(root, "public");

if (!fs.existsSync(standaloneDir)) {
  throw new Error(
    "Next.js standalone output was not created. Check next.config.ts output='standalone'."
  );
}

if (fs.existsSync(staticDir)) {
  fs.mkdirSync(
    path.join(standaloneDir, ".next"),
    { recursive: true }
  );

  fs.cpSync(
    staticDir,
    path.join(standaloneDir, ".next", "static"),
    { recursive: true }
  );
}

if (fs.existsSync(publicDir)) {
  fs.cpSync(
    publicDir,
    path.join(standaloneDir, "public"),
    { recursive: true }
  );
}

console.log(
  "\nBuild completed: PostgreSQL migrations applied and standalone output prepared."
);
