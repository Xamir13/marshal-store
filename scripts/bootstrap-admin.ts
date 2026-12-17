/**
 * BLUE HOME administrator bootstrap.
 *
 * Reads ADMIN_PHONE / ADMIN_PASSWORD from the server environment and
 * upserts the initial administrator account with a securely hashed password.
 * The credentials are never hardcoded here and never reach the client bundle.
 *
 * Security behavior:
 *  - The created account gets role ADMIN directly in the database.
 *  - Public registration can never create an ADMIN account.
 *  - Any OTHER pre-existing ADMIN created by older sandbox seeds (different
 *    phone) is disabled, so exactly one active administrator remains.
 *  - mustChangePassword is true so the initial password must be replaced at
 *    the first admin login.
 *
 * Run: bun scripts/bootstrap-admin.ts
 */
import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/password";

const db = new PrismaClient();

async function main() {
  const phone = process.env.ADMIN_PHONE;
  const password = process.env.ADMIN_PASSWORD;

  if (!phone || !password) {
    console.error("ADMIN_PHONE / ADMIN_PASSWORD are not set — aborting bootstrap.");
    process.exit(1);
  }
  if (!/^09\d{9}$/.test(phone)) {
    console.error("ADMIN_PHONE must be an 11-digit Iranian mobile number starting with 09.");
    process.exit(1);
  }
  if (password.length < 12 || password === "CHANGE_ME_Strong1") {
    console.error("ADMIN_PASSWORD must be a unique password with at least 12 characters.");
    process.exit(1);
  }

  const admin = await db.user.upsert({
    where: { phone },
    update: {
      role: "ADMIN",
      isDisabled: false,
      mustChangePassword: true,
      passwordHash: hashPassword(password), // (re)apply the configured initial password
    },
    create: {
      firstName: "مدیر",
      lastName: "فروشگاه",
      phone,
      passwordHash: hashPassword(password),
      role: "ADMIN",
      isDisabled: false,
      mustChangePassword: true,
    },
  });

  // Disable any other admin account (e.g. leftovers from sandbox seeds) so the
  // store has exactly one active administrator — the configured one.
  const others = await db.user.updateMany({
    where: { role: "ADMIN", id: { not: admin.id } },
    data: { isDisabled: true, mustChangePassword: false },
  });

  // Kill any stale sessions of the configured admin after a password (re)apply.
  await db.session.deleteMany({ where: { userId: admin.id } });

  console.log(`Admin ready: ${phone} (role=ADMIN, sessions revoked).`);
  console.log(`Other admin accounts disabled: ${others.count}.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
