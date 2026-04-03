import Link from "next/link";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Blog | Naturexpress",
  description:
    "Latest insights on EUDR compliance, sustainability, and exports for Indian businesses.",
};

type Post = {
  slug: string;
  title: string;
  description: string;
  date: string;
};

const posts: Post[] = [
  {
    slug: "eudr-compliance-indian-coffee-exporters-2026",
    title: "EUDR Compliance for Indian Coffee Exporters (2026)",
    description:
      "Complete guide for Indian exporters to comply with EUDR regulations and avoid penalties.",
    date: "2026-03-18",
  },
];

export default function BlogPage() {
  return (
    <main className="min-h-screen px-6 py-12 max-w-5xl mx-auto">
      {/* Header */}
      <section className="mb-10">
        <h1 className="text-4xl font-bold mb-4">Naturexpress Blog</h1>
        <p className="text-gray-600 text-lg">
          Insights, guides, and updates on EUDR compliance and sustainable exports.
        </p>
      </section>

      {/* Blog List */}
      <section className="grid gap-6">
        {posts.map((post) => (
          <article
            key={post.slug}
            className="border rounded-xl p-6 hover:shadow-md transition"
          >
            <Link href={`/blog/${post.slug}`}>
              <h2 className="text-2xl font-semibold mb-2 hover:underline">
                {post.title}
              </h2>
            </Link>

            <p className="text-gray-600 mb-3">{post.description}</p>

            <span className="text-sm text-gray-400">
              {new Date(post.date).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </span>
          </article>
        ))}
      </section>

      {/* Empty State (future safe) */}
      {posts.length === 0 && (
        <div className="text-center text-gray-500 mt-10">
          No blog posts available yet.
        </div>
      )}
    </main>
  );
}