import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';

const projects = defineCollection({
  loader: glob({ pattern: '*.mdx', base: './src/content/projects' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      description: z.string(),
      cover: image(),
      coverAlt: z.string(),
      tags: z.array(z.string()),
      codeUrl: z.url().optional(),
      live: z.object({ label: z.string(), url: z.url() }).optional(),
    }),
});

const blog = defineCollection({
  loader: glob({ pattern: '*.mdx', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.date(),
    frontPage: z.boolean().default(false),
    tags: z.array(z.string()).default([]),
  }),
});

const glossary = defineCollection({
  loader: glob({ pattern: '*.mdx', base: './src/content/glossary' }),
  schema: z.object({
    title: z.string(),
    shortDefinition: z.string(),
    definition: z.string(),
    description: z.string(),
    level: z.enum(['beginner', 'intermediate', 'advanced']),
    related: z.array(z.string()).default([]),
  }),
});

export const collections = { projects, blog, glossary };
