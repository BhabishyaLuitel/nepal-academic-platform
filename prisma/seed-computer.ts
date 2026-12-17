// Runs only the Computer (Grades 3–7) seed against an existing database:
//   npx tsx prisma/seed-computer.ts
import "dotenv/config";
import { PrismaClient } from "../app/generated/prisma/client.ts";
import { PrismaPg } from "@prisma/adapter-pg";
import { seedComputer } from "./computer/seed-computer.ts";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

seedComputer(prisma)
  .then(() => console.log("Computer seed complete."))
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
