import { useState } from 'react';
import { GetStaticPaths, GetStaticProps, NextPage } from 'next';
import Head from 'next/head';
import Image from 'next/image';
import { Elements } from '@stripe/react-stripe-js';
import { api } from '../../lib/api';
import { Product, Variant } from '../../lib/types';
import { getStripe } from '../../lib/stripe';
import { useCheckout } from '../../hooks/useCheckout';
import { InventoryBadge } from '../../components/product/InventoryBadge';
import { PaymentForm } from '../../components/checkout/PaymentForm';
import { VariantSelector } from '@/app/components/product/VariantSelect';

interface Props {
  product: Product;
}

// ── SERVER-SIDE ────────────────────────────────────────────────────────────

export const getStaticPaths: GetStaticPaths = async () => {
  const slugs = await api.products.slugs();

  return {
    paths: slugs.map(({ slug }) => ({ params: { slug } })),
    // 'blocking' SSR-renders new slugs on first request,
    // then caches them — handles products added after build
    fallback: 'blocking',
  };
};

export const getStaticProps: GetStaticProps<Props> = async ({ params }) => {
  try {
    const product = await api.products.bySlug(params!.slug as string);
    return {
      props: { product },
      revalidate: 60,
    };
  } catch {
    return { notFound: true };   // 404 for unpublished or deleted products
  }
};

// ── CLIENT-SIDE ────────────────────────────────────────────────────────────

const ProductPage: NextPage<Props> = ({ product }) => {
  const [selectedVariant, setSelectedVariant] = useState<Variant | null>(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [showCheckout, setShowCheckout] = useState(false);

  const { state: checkout, initiateCheckout, confirmPayment, reset } = useCheckout();

  const finalPrice = selectedVariant
    ? product.basePrice + selectedVariant.priceDelta
    : product.basePrice;

  const handleAddToCart = async () => {
    if (!selectedVariant) return;
    setShowCheckout(true);
  };

  const handleInitiatePayment = async (
    customerEmail: string,
    customerName: string,
  ) => {
    if (!selectedVariant) return;
    await initiateCheckout(
      [{
        variantId:    selectedVariant.id,
        quantity:     1,
        productTitle: product.title,
        variantLabel: `${selectedVariant.material}${selectedVariant.size ? ` — Size ${selectedVariant.size}` : ''}`,
        unitPrice:    finalPrice,
        imageUrl:     product.images[0]?.url ?? '',
      }],
      { email: customerEmail, name: customerName },
      {
        line1:      '—',         // collected in the Stripe form itself
        city:       '—',
        state:      '—',
        postalCode: '—',
        country:    'US',
      },
    );
  };

  return (
    <>
      <Head>
        <title>{product.title} — Jewelry Store</title>
        <meta name="description" content={product.description} />
        {/* Open Graph for social sharing */}
        <meta property="og:title" content={product.title} />
        <meta property="og:image" content={product.images[0]?.url} />
      </Head>

      <main className="mx-auto max-w-6xl px-6 py-12">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-2">

          {/* ── Left: Image Gallery ─────────────────────────────────── */}
          <div className="space-y-3">
            {/* Main image */}
            <div className="relative aspect-square overflow-hidden rounded-sm bg-stone-100">
              {product.images[activeImageIndex] && (
                <Image
                  src={product.images[activeImageIndex].url}
                  alt={product.images[activeImageIndex].altText || product.title}
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                  priority
                />
              )}
            </div>

            {/* Thumbnails */}
            {product.images.length > 1 && (
              <div className="flex gap-2">
                {product.images.map((img, i) => (
                  <button
                    key={img.id}
                    onClick={() => setActiveImageIndex(i)}
                    className={[
                      'relative h-16 w-16 overflow-hidden rounded-sm border-2 transition-all',
                      i === activeImageIndex
                        ? 'border-stone-900'
                        : 'border-transparent opacity-60 hover:opacity-100',
                    ].join(' ')}
                  >
                    <Image
                      src={img.url}
                      alt={img.altText || `View ${i + 1}`}
                      fill
                      className="object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* ── Right: Product Info ──────────────────────────────────── */}
          <div className="flex flex-col gap-6">
            {/* Title & price */}
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-stone-400">
                Fine Jewelry
              </p>
              <h1 className="font-serif text-4xl font-light text-stone-900">
                {product.title}
              </h1>
              <p className="mt-3 font-mono text-2xl text-stone-800">
                ${finalPrice.toFixed(2)}
              </p>
            </div>

            {/* Description */}
            <p className="leading-relaxed text-stone-500">{product.description}</p>

            {/* Variant selector */}
            <VariantSelector
              variants={product.variants}
              selectedId={selectedVariant?.id ?? null}
              basePrice={product.basePrice}
              onSelect={setSelectedVariant}
            />

            {/* Live inventory badge — client-side only */}
            <InventoryBadge variantId={selectedVariant?.id ?? null} />

            {/* CTA */}
            <button
              onClick={handleAddToCart}
              disabled={!selectedVariant || selectedVariant.inventory.availableQuantity === 0}
              className={[
                'mt-2 w-full rounded py-4 text-sm font-semibold uppercase tracking-widest transition-all duration-200',
                !selectedVariant
                  ? 'cursor-not-allowed bg-stone-100 text-stone-400'
                  : selectedVariant.inventory.availableQuantity === 0
                    ? 'cursor-not-allowed bg-stone-100 text-stone-400 line-through'
                    : 'bg-stone-900 text-white hover:bg-stone-700 active:scale-[0.99]',
              ].join(' ')}
            >
              {!selectedVariant
                ? 'Select a variant'
                : selectedVariant.inventory.availableQuantity === 0
                  ? 'Out of Stock'
                  : 'Purchase'}
            </button>
          </div>
        </div>
      </main>

      {/* ── Checkout Drawer ───────────────────────────────────────────── */}
      {showCheckout && (
        <CheckoutDrawer
          product={product}
          variant={selectedVariant!}
          finalPrice={finalPrice}
          checkoutState={checkout}
          onInitiate={handleInitiatePayment}
          onConfirm={confirmPayment}
          onClose={() => { setShowCheckout(false); reset(); }}
        />
      )}
    </>
  );
};

// ── Checkout Drawer ────────────────────────────────────────────────────────
// Co-located because it uses product/variant/checkout context directly

interface DrawerProps {
  product: Product;
  variant: Variant;
  finalPrice: number;
  checkoutState: ReturnType<typeof useCheckout>['state'];
  onInitiate: (email: string, name: string) => void;
  onConfirm: Parameters<ReturnType<typeof useCheckout>['confirmPayment']>[0] extends infer S ? (stripe: S, elements: any) => void : never;
  onClose: () => void;
}

function CheckoutDrawer({
  product, variant, finalPrice,
  checkoutState, onInitiate, onConfirm, onClose,
}: DrawerProps) {
  const [email, setEmail] = useState('');
  const [name, setName]   = useState('');

  const isPaymentReady = checkoutState.status === 'payment' && checkoutState.clientSecret;

  return (
    // Backdrop
    <div
      className="fixed inset-0 z-50 flex items-end justify-end bg-black/40 backdrop-blur-sm sm:items-start"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      {/* Drawer panel */}
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl sm:h-screen">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-100 px-6 py-5">
          <h2 className="font-serif text-xl text-stone-900">Checkout</h2>
          <button
            onClick={onClose}
            className="text-stone-400 transition hover:text-stone-700"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {/* Order summary */}
          <div className="rounded bg-stone-50 p-4">
            <p className="text-sm font-medium text-stone-900">{product.title}</p>
            <p className="text-xs text-stone-500">
              {variant.material}{variant.size ? ` — Size ${variant.size}` : ''}
            </p>
            <p className="mt-2 font-mono text-sm font-semibold text-stone-900">
              ${finalPrice.toFixed(2)}
            </p>
          </div>

          {/* Phase 1: Customer details */}
          {checkoutState.status === 'idle' || checkoutState.status === 'reserving' ? (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-stone-500 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded border border-stone-200 px-3 py-2.5 text-sm focus:border-stone-900 focus:outline-none"
                  placeholder="Jane Doe"
                />
              </div>
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-stone-500 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded border border-stone-200 px-3 py-2.5 text-sm focus:border-stone-900 focus:outline-none"
                  placeholder="jane@example.com"
                />
              </div>

              {checkoutState.errorMessage && (
                <p className="text-sm text-red-600">{checkoutState.errorMessage}</p>
              )}

              <button
                onClick={() => onInitiate(email, name)}
                disabled={!email || !name || checkoutState.status === 'reserving'}
                className="w-full rounded bg-stone-900 py-3.5 text-sm font-semibold uppercase tracking-widest text-white hover:bg-stone-700 disabled:opacity-50 transition-all"
              >
                {checkoutState.status === 'reserving' ? 'Reserving…' : 'Continue to Payment'}
              </button>
            </div>
          ) : null}

          {/* Phase 2: Stripe Elements */}
          {isPaymentReady && (
            <Elements
              stripe={getStripe()}
              options={{
                clientSecret: checkoutState.clientSecret!,
                appearance: {
                  theme: 'stripe',
                  variables: {
                    colorPrimary: '#1c1917',      // stone-900
                    borderRadius: '4px',
                    fontFamily: 'inherit',
                  },
                },
              }}
            >
              <PaymentForm
                orderId={checkoutState.orderId!}
                isConfirming={checkoutState.status === 'confirming'}
                errorMessage={checkoutState.errorMessage}
                onSubmit={(stripe, elements) =>
                  onConfirm(
                    stripe!,
                    elements!,
                    `${window.location.origin}/order-success?orderId=${checkoutState.orderId}`,
                  )
                }
              />
            </Elements>
          )}

          {/* Error state */}
          {checkoutState.status === 'error' && !isPaymentReady && (
            <div className="rounded bg-red-50 p-4 text-sm text-red-700">
              {checkoutState.errorMessage}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ProductPage;