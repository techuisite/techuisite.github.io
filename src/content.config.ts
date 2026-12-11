import { defineCollection, z } from 'astro:content';
import { blogLoader } from './utils/blog-loader';

// These values are derived by the loader. Authors only write a heading and body.
const postSchema = z.object({
  title: z.string().min(1),
  pubDate: z.coerce.date(),
  link: z.string().url().optional(),
  image: z.string().optional(),
  description: z.string(),
  wordCount: z.number(),
});

const blog = defineCollection({ loader: blogLoader('blog'), schema: postSchema });

// Test posts (src/content/sandbox) use the same format as real posts but appear only
// under the unlisted /sandbox pages: never on the homepage, archive or RSS feed.
const sandbox = defineCollection({ loader: blogLoader('sandbox'), schema: postSchema });

export const collections = { blog, sandbox };
