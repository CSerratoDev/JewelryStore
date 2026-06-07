import { GetStaticProps, NextPage } from 'next';
import Head from 'next/head';
import Image from 'next/image';
import Link from 'next/link';
import { api } from '../lib/api';
import { Product } from '../lib/types';

interface Props {
  products: Product[];
  generatedAt: string;
}

// ── SERVER-SIDE (build time + ISR revalidation) ───────────────────────────
export const getStaticProps: GetStaticProps<Props> = async () => {
  const products = await api.products.list();

  return {
    props: {
      products,
      generatedAt: new Date().toISOString(),
    },
    // ISR: re-generate this page in the background if a request
    // arrives after 60 seconds — stale-while-revalidate
    revalidate: 60,
  };
};

// ── CLIENT-SIDE (hydrated from static props) ──────────────────────────────
const CatalogPage: NextPage<Props> = ({ products, generatedAt }) => {
  return (
    <>
      <Head>
        <title>Collection — Jewelry Store</title>
        <meta name="description" content="Handcrafted luxury jewelry" />
      </Head>

      <main className="mx-auto max-w-7xl px-6 py-16">
        {/* Header */}
        <header className="mb-16 text-center">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.3em] text-stone-400">
            Handcrafted Collection
          </p>
          <h1 className="font-serif text-5xl font-light tracking-tight text-stone-900">
            Fine Jewelry
          </h1>
        </header>

        {/* Product Grid */}
        <div className="grid grid-cols-1 gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product, i) => (
            <ProductCard key={product.id} product={product} priority={i < 3} />
          ))}
        </div>

        {/* ISR debug info — remove in production */}
        {process.env.NODE_ENV === 'development' && (
          <p className="mt-16 text-center text-xs text-stone-300">
            Page generated at {new Date(generatedAt).toLocaleTimeString()}
          </p>
        )}
      </main>
    </>
  );
};

// Inline card — co-located because it's only used here
function ProductCard({ product, priority }: { product: Product; priority: boolean }) {
  const coverImage = product.images[0];
  const lowestPrice = Math.min(
    ...product.variants.map((v) => product.basePrice + v.priceDelta),
  );

  return (
    <Link href={`/products/${product.slug}`} className="group block">
      {/* Image */}
      <div className="relative mb-5 aspect-square overflow-hidden rounded-sm bg-stone-100">
        {coverImage ? (
          <Image
            src={coverImage.url}
            alt={coverImage.altText || product.title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-700 group-hover:scale-105"
            priority={priority}   // LCP optimization for above-fold images
          />
        ) : (
          <div className="flex h-full items-center justify-center text-stone-300">
            No image
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex items-start justify-between">
        <div>
          <h2 className="font-serif text-lg text-stone-900 group-hover:text-stone-600 transition-colors">
            {product.title}
          </h2>
          <p className="mt-0.5 text-sm text-stone-400">
            {product.variants.length} variant{product.variants.length !== 1 ? 's' : ''}
          </p>
        </div>
        <p className="font-mono text-sm text-stone-700">
          from ${lowestPrice.toFixed(2)}
        </p>
      </div>
    </Link>
  );
}

export default CatalogPage;