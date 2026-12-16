/** Shapes of old-site.json (written by scripts/old-site/export.sh from the Laravel database). */

export type OldProduct = {
  id: number
  image: string
  name: string
  name_ar: string
  intro_text: string | null
  intro_text_ar: string | null
  description: string
  description_ar: string
  old_price: string | null
  price: string
  is_available: number
  published: number
  featured: number
  meta_description: string | null
  meta_description_ar: string | null
  category_id: number
  created_at: string | null
}

export type OldProductImage = { id: number; product_id: number; image_path: string }

export type OldBlog = {
  id: number
  title: string
  title_ar: string
  intro_text: string | null
  intro_text_ar: string | null
  body: string
  body_ar: string
  iframe: string | null
  image: string
  published: number
  meta_description: string | null
  meta_description_ar: string | null
  category_id: number
  created_at: string | null
}

export type OldService = { id: number; title: string; title_ar: string; image: string }

export type OldSite = {
  exportedAt?: string
  products: OldProduct[]
  product_images: OldProductImage[]
  product_categories: { id: number; name: string; name_ar: string }[]
  blogs: OldBlog[]
  blog_categories: { id: number; name: string }[]
  services: OldService[]
  portfolios: { id: number; title: string; image: string }[]
}

/** A value in both languages. */
export type Bi = { en: string; ar: string }
