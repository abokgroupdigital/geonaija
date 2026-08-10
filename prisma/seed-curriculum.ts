import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

const topics = [
  { subject: "Nigerian History", level: "JSS1" as const, term: "FIRST" as const, week: "1", title: "Introduction to History", content: "Meaning; importance; sources of Nigerian history (oral, written, archaeology, artifacts, traditions)." },
  { subject: "Nigerian History", level: "JSS1" as const, term: "FIRST" as const, week: "2", title: "Nigerian Peoples and Languages", content: "Major ethnic groups and their locations; languages and diversity." },
  { subject: "Nigerian History", level: "JSS1" as const, term: "FIRST" as const, week: "3", title: "Early Settlements in Nigeria", content: "Nok culture, Igbo-Ukwu, Ife, Benin." },
  { subject: "Nigerian History", level: "JSS1" as const, term: "FIRST" as const, week: "4", title: "Origins of Nigerian Societies", content: "Myths of origin (Yoruba, Hausa, Igbo, others)." },
  { subject: "Nigerian History", level: "JSS1" as const, term: "FIRST" as const, week: "6", title: "Traditional Political Systems I", content: "Yoruba kingdoms (Oyo, Ife); Igbo village democracy." },
  { subject: "Nigerian History", level: "JSS1" as const, term: "FIRST" as const, week: "8", title: "Traditional Political Systems II", content: "Hausa/Fulani emirate system; Kanem-Bornu empire." },
  { subject: "Nigerian History", level: "JSS1" as const, term: "FIRST" as const, week: "9", title: "Nigerian Art and Culture", content: "Traditional art forms; festivals; cultural identity." },
  { subject: "Nigerian History", level: "JSS1" as const, term: "FIRST" as const, week: "10", title: "Early Trade and Exchange", content: "Local trade; trans-Saharan trade; trade routes." },

  { subject: "Nigerian History", level: "JSS1" as const, term: "SECOND" as const, week: "1", title: "Islam in Nigeria", content: "Introduction; spread; impact on society." },
  { subject: "Nigerian History", level: "JSS1" as const, term: "SECOND" as const, week: "2", title: "Christianity in Nigeria", content: "Introduction; spread; impact on society." },
  { subject: "Nigerian History", level: "JSS1" as const, term: "SECOND" as const, week: "3", title: "European Contact with Nigeria", content: "Portuguese arrival; missionaries; traders." },
  { subject: "Nigerian History", level: "JSS1" as const, term: "SECOND" as const, week: "4", title: "Trans-Atlantic Slave Trade", content: "Meaning; causes; effects on Nigeria." },
  { subject: "Nigerian History", level: "JSS1" as const, term: "SECOND" as const, week: "6", title: "Abolition of Slave Trade", content: "Humanitarian movements; British involvement." },
  { subject: "Nigerian History", level: "JSS1" as const, term: "SECOND" as const, week: "8", title: "Legitimate Trade", content: "Palm oil trade; economic effects." },
  { subject: "Nigerian History", level: "JSS1" as const, term: "SECOND" as const, week: "9", title: "British Conquest of Nigerian Territories", content: "Methods of conquest; resistance by Nigerian states." },
  { subject: "Nigerian History", level: "JSS1" as const, term: "SECOND" as const, week: "10", title: "Amalgamation of 1914", content: "Reasons; impact." },

  { subject: "Nigerian History", level: "JSS1" as const, term: "THIRD" as const, week: "1", title: "Colonial Administration", content: "Indirect rule; direct rule; examples in Nigeria." },
  { subject: "Nigerian History", level: "JSS1" as const, term: "THIRD" as const, week: "2", title: "Reactions to Colonialism I", content: "Resistance by Benin, Ekumeku, Satiru." },
  { subject: "Nigerian History", level: "JSS1" as const, term: "THIRD" as const, week: "3", title: "Reactions to Colonialism II", content: "Resistance by Sokoto Caliphate, Tiv, Igbo." },
  { subject: "Nigerian History", level: "JSS1" as const, term: "THIRD" as const, week: "4", title: "Education in Colonial Nigeria", content: "Missionary education; Western schools; effects." },
  { subject: "Nigerian History", level: "JSS1" as const, term: "THIRD" as const, week: "6", title: "Nationalism in Nigeria I", content: "Early nationalist leaders (Herbert Macaulay, Nnamdi Azikiwe)." },
  { subject: "Nigerian History", level: "JSS1" as const, term: "THIRD" as const, week: "8", title: "Nationalism in Nigeria II", content: "Obafemi Awolowo, Ahmadu Bello, Anthony Enahoro." },
  { subject: "Nigerian History", level: "JSS1" as const, term: "THIRD" as const, week: "9", title: "Nigerian Newspapers and Nationalism", content: "Role of the press in the independence struggle." },
  { subject: "Nigerian History", level: "JSS1" as const, term: "THIRD" as const, week: "10", title: "Road to Independence", content: "Constitutional developments (Clifford, Richards, Macpherson, Lyttleton)." },
];

async function main() {
  for (const t of topics) {
    await prisma.curriculumTopic.upsert({
      where: {
        subject_level_term_week: {
          subject: t.subject,
          level: t.level,
          term: t.term,
          week: t.week,
        },
      },
      update: t,
      create: t,
    });
  }
  console.log(`Seeded ${topics.length} curriculum topics`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });