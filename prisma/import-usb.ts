// Copies the DJ USB into UsbTrack from the sorter's library file, replacing what was there.
//   npx tsx prisma/import-usb.ts [path/to/bibliotheek.json] [--dry]
// Run again after every inbox round. Your data only: never run it against the cat database.
import "dotenv/config";
import { readFileSync } from "node:fs";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { parseLibrary } from "../src/lib/crates/usb";

const dry = process.argv.includes("--dry");
const file = process.argv.slice(2).find((a) => !a.startsWith("--")) ?? "C:/Users/vince/Music/USB/_app/bibliotheek.json";
const CAT_PROJECT = "ipcjkxtwyiumfvijxmsg";

if ((process.env.DATABASE_URL ?? "").includes(CAT_PROJECT)) {
  console.error("This is the cat database: this script is for your own data only.");
  process.exit(1);
}

const rows = parseLibrary(JSON.parse(readFileSync(file, "utf8")));
const perGenre = new Map<string, number>();
for (const r of rows) perGenre.set(r.genre, (perGenre.get(r.genre) ?? 0) + 1);
console.log(`${rows.length} tracks in ${file}`);
for (const [genre, n] of perGenre) console.log(`  ${genre.padEnd(24)} ${n}`);
console.log(`  without an artist         ${rows.filter((r) => !r.artist).length}`);

if (dry) {
  console.log("--dry: nothing written.");
} else {
  const prisma = new PrismaClient({ adapter: new PrismaPg(new Pool({ connectionString: process.env.DATABASE_URL })) });
  prisma
    .$transaction([prisma.usbTrack.deleteMany(), prisma.usbTrack.createMany({ data: rows })])
    .then(([gone, made]) => console.log(`Replaced ${gone.count} with ${made.count}.`))
    .finally(() => prisma.$disconnect());
}
