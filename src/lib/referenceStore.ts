import { cache } from "react";
import { prisma } from "./prisma";
import {
  resolveReferences,
  toModelParameters,
  type ModelParameters,
  type ResolvedReference,
} from "./referenceValues";

/** Referans değerleri veritabanından okur ve varsayılanlarla birleştirir (istek başına önbellekli). */
export const getResolvedReferences = cache(async (): Promise<ResolvedReference[]> => {
  const rows = await prisma.referenceValue.findMany();
  return resolveReferences(rows);
});

export const getModelParameters = cache(async (): Promise<ModelParameters> => {
  return toModelParameters(await getResolvedReferences());
});
