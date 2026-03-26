import { defineCollection, z } from "astro:content";

const trips = defineCollection({
  type: "content",
  schema: z.object({
    tripId: z.string(),
    locale: z.enum(["cs", "en", "es"]),
    sortOrder: z.number().int().nonnegative(),
    featured: z.boolean().default(false),
    title: z.string(),
    excerpt: z.string(),
    addressLabel: z.string(),
    query: z.string().optional(),
    coordinates: z.object({
      lat: z.number(),
      lng: z.number(),
    }),
    strollerAccess: z.enum(["yes", "partial", "no"]),
    walkKm: z.number().nullable().optional(),
    walkNote: z.string(),
    walkCategory: z.enum(["short", "medium", "long", "flex"]),
    parking: z.enum(["free", "paid", "none", "limited"]),
    difficulty: z.enum(["easy", "moderate", "hard"]),
    refreshments: z.string(),
    refreshmentsAvailability: z.enum(["yes", "limited", "no", "unknown"]),
    swimming: z.string(),
    swimmingAvailability: z.enum(["yes", "limited", "no", "unknown"]),
    playground: z.enum(["yes", "no", "limited"]),
    heroImage: z.string().optional(),
    gallery: z.array(z.string()).default([]),
  }),
});

export const collections = {
  trips,
};
