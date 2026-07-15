"use server";

import prisma from "../lib/prisma";

export async function getStateDetails(iso: string) {
  return prisma.state.findUnique({
    where: { id: iso },
    include: { resources: true },
  });
}