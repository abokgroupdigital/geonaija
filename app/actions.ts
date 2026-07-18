"use server";

import prisma from "../lib/prisma";

export async function getStateDetails(iso: string) {
  return prisma.state.findUnique({
    where: { id: iso },
    include: { resources: true },
  });
}

export async function getStats() {
  const [statesWithData, totalResources] = await Promise.all([
    prisma.state.count(),
    prisma.resource.count(),
  ]);
  return { statesWithData, totalResources };
}
export async function getAllStatesLite() {
  return prisma.state.findMany({
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
}
export async function getStateDetailsByName(name: string) {
  return prisma.state.findUnique({
    where: { name },
    include: { resources: true },
  });
}
export async function getAllResources() {
  return prisma.resource.findMany({
    include: { state: { select: { name: true, geopoliticalZone: true } } },
    orderBy: { name: "asc" },
  });
}