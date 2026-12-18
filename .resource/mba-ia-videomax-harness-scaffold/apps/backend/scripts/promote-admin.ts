#!/usr/bin/env tsx
/**
 * Bootstrap CLI for the F12 administration panel.
 *
 * Usage: npx tsx scripts/promote-admin.ts <email>
 *
 * Promotes the user owning <email> to `is_admin = true`. Used to create the
 * first admin out-of-band; registration intentionally does not expose the
 * admin flag, so the deployer must run this script after seeding.
 */

import "dotenv/config";
import { PrismaClient } from "@prisma/client";

async function main(): Promise<number> {
  const email = process.argv[2];
  if (!email) {
    console.error("Usage: tsx scripts/promote-admin.ts <email>");
    return 2;
  }

  const prisma = new PrismaClient();
  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      console.error(`No user found with email "${email}".`);
      return 1;
    }
    await prisma.user.update({ where: { id: user.id }, data: { isAdmin: true } });
    console.log(JSON.stringify({ promoted: { id: user.id, email: user.email } }));
    return 0;
  } finally {
    await prisma.$disconnect();
  }
}

const code = await main();
process.exit(code);
