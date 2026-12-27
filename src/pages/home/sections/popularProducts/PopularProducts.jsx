import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import { ShoppingCart, LayoutGrid, ArrowRight } from "lucide-react";

import ProductLoader from "../../../../Spinner/ProductLoader";
import useFlashSaleStatus from "../../../../hooks/useFlashSaleStatus";

const formatMoney = (n) => Number(n || 0).toLocaleString();

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05, delayChildren: 0.1 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { type: "spring", stiffness: 260, damping: 25 },
  },
  hover: {
    y: -6,
    boxShadow: "0px 12px 30px rgba(0, 0, 0, 0.06)",
    transition: { type: "spring", stiffness: 400, damping: 20 },
  },
  tap: { scale: 0.98 },
};

const imageVariants = {
  hover: {
    scale: 1.05,
    transition: { duration: 0.4, ease: "easeOut" },
  },
};

// Reused by both Popular Products and each configured homepage category.
export const ProductGridSection = ({
  title, viewMoreTo, products = [], visibleProducts = products.length,
  onLoadMore, campaignActive, headerVariant = "default",
}) => {
  const navigate = useNavigate();
  const handleOrderNow = (productId) => {
    navigate(`/product-details/${productId}`);
  };

  const handleAddToCart = (e, productId) => {
    e.preventDefault();
    e.stopPropagation();
    navigate(`/product-details/${productId}`);
  };

  return (
    <>
      {headerVariant === "category" ? (
        <div className="mx-auto max-w-7xl px-2 md:px-4 font-quicksand">
          <div className="flex items-center justify-between gap-3 rounded-xl border border-orange-100 bg-[#FFF4EB] px-3 py-3 sm:px-5">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-orange-100 bg-white text-[#F77426] sm:h-12 sm:w-12">
                <LayoutGrid className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2 className="break-words text-base font-bold tracking-tight text-slate-900 md:text-2xl">{title}</h2>
                <p className="hidden text-xs font-medium text-slate-600 sm:block">Explore our collection</p>
              </div>
            </div>
            <Link to={viewMoreTo} aria-label={`Shop all ${title}`} className="group flex min-h-[44px] shrink-0 items-center gap-2 rounded-lg bg-[#F77426] px-3 text-xs font-bold text-slate-950 transition-colors hover:bg-orange-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-700 sm:px-5 sm:text-sm">
              Shop All <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      ) : (
      <div className="bg-white md:pt-6 pt-0 md:pb-2 pb-0 font-quicksand">
        <div className="mx-auto flex max-w-7xl items-center justify-between border-b border-slate-100 px-4 pb-4">
          <div className="relative">
            <h2 className="text-lg md:text-2xl font-bold text-slate-900 tracking-tight">
              {title}
            </h2>
            <div className="absolute -bottom-[10px] left-0 h-1 w-28 rounded-full bg-gradient-to-r from-[#A10D0D] to-[#FFC107]" />
          </div>

          <Link
            to={viewMoreTo}
            className="flex items-center gap-1 text-xs font-bold text-sky-500 transition hover:text-sky-600 md:text-sm"
          >
            View More <span>»</span>
          </Link>
        </div>
      </div>
      )}

      <section className="mx-auto max-w-7xl px-2 md:pb-6 pb-4 pt-4 md:px-4 font-quicksand">
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 md:gap-5 lg:grid-cols-5 xl:grid-cols-5"
        >
          <AnimatePresence>
            {products.slice(0, visibleProducts).map((product, idx) => {
              const originalPrice = Number(product?.price || 0);

              const flashEnabled =
                campaignActive && product?.flashSale?.enabled;

              const price = flashEnabled
                ? Number(product?.flashSale?.salePrice || originalPrice)
                : originalPrice;

              const regularPrice = flashEnabled
                ? originalPrice
                : Number(product?.regularPrice || 0);

              const stockNumber = Number(product?.stock || 0);

              const discount = flashEnabled
                ? Number(product?.flashSale?.discountPercent || 0)
                : regularPrice > price
                ? Math.round(((regularPrice - price) / regularPrice) * 100)
                : 0;

              const isOutOfStock =
                product?.status === "out_of_stock" || stockNumber === 0;

              const isPreBook =
                product?.preBook?.enabled === true &&
                product?.preBook?.closed !== true;

              const imageSrc = Array.isArray(product?.productImage)
                ? product.productImage[0]
                : product?.productImage;

              let badgeText = "";
              let badgeCls = "";

              // 👈 Out of stock hole 1st priority-te OUT OF STOCK badge dekhabe
              if (isOutOfStock) {
                badgeText = "OUT OF STOCK";
                badgeCls = "bg-rose-500 text-white";
              } else if (discount > 0) {
                badgeText = `${discount}% OFF`;
                badgeCls = "bg-red-500 text-white";
              } else if (idx % 4 === 0) {
                badgeText = "NEW";
                badgeCls = "bg-sky-400 text-white";
              } else if (idx % 3 === 0) {
                badgeText = "HOT";
                badgeCls = "bg-[#F77426] text-white";
              }

              return (
                <motion.div
                  key={product._id}
                  variants={cardVariants}
                  initial="hidden"
                  animate="visible"
                  whileHover={!isOutOfStock || isPreBook ? "hover" : undefined}
                  whileTap={!isOutOfStock || isPreBook ? "tap" : undefined}
                  className="group/card relative flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-100 bg-white p-2.5 shadow-sm"
                >
                  {badgeText && (
                    <div
                      className={`absolute right-3 top-3 z-30 rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-wider shadow-sm md:text-[10px] ${badgeCls}`}
                    >
                      {badgeText}
                    </div>
                  )}

                  <Link
                    to={`/product-details/${product._id}`}
                    className="group relative block overflow-hidden rounded-xl bg-slate-50/40 p-2"
                  >
                    <div className="relative flex h-36 items-center justify-center overflow-hidden sm:h-44 md:h-48">
                      <motion.img
                        src={imageSrc}
                        alt={product.productName}
                        loading="lazy"
                        variants={imageVariants}
                        className="max-h-full max-w-full object-contain mix-blend-multiply"
                      />
                    </div>
                  </Link>

                  <div className="flex flex-1 flex-col justify-between pt-2.5">
                    <div className="space-y-1">
                      <Link to={`/product-details/${product._id}`}>
                        <h3 className="line-clamp-2 min-h-[32px] text-xs font-bold leading-snug text-slate-800 transition hover:text-[#F77426] sm:min-h-[38px] sm:text-sm">
                          {product.productName}
                        </h3>
                      </Link>
                    </div>

                    <div className="mt-2">
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-sm font-black text-[#F77426] sm:text-base">
                          ৳{formatMoney(price)}
                        </span>

                        {regularPrice > price && (
                          <span className="text-[10px] font-medium text-slate-400 line-through sm:text-xs">
                            ৳{formatMoney(regularPrice)}
                          </span>
                        )}
                      </div>

                      {!isOutOfStock && stockNumber > 0 && stockNumber < 20 && (
                        <div className="mt-1.5">
                          <div className="mb-0.5 text-[9px] font-bold text-orange-500">
                            Only {stockNumber} left!
                          </div>
                          <div className="h-1 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-1 rounded-full bg-gradient-to-r from-orange-500 to-red-500"
                              style={{
                                width: `${Math.min(
                                  (stockNumber / 20) * 100,
                                  100
                                )}%`,
                              }}
                            />
                          </div>
                        </div>
                      )}

                      {/* ─── DYNAMIC BUTTON SECTION ─── */}
                      <div className="mt-3 flex items-center gap-1.5">
                        <button
                          onClick={() => handleOrderNow(product._id)}
                          disabled={isOutOfStock && !isPreBook}
                          className={`flex-1 h-8 sm:h-9 rounded-lg text-xs font-bold transition-all flex items-center justify-center ${
                            !isOutOfStock
                              ? "bg-[#F77426] text-white hover:bg-[#e0631a] active:scale-95 shadow-sm"
                              : isPreBook
                              ? "bg-blue-600 text-white hover:bg-blue-700 active:scale-95 shadow-sm"
                              : "bg-slate-100 text-slate-400 cursor-not-allowed"
                          }`}
                        >
                          {!isOutOfStock
                            ? "Order Now"
                            : isPreBook
                            ? "Pre-Book"
                            : "Out of Stock"}
                        </button>

                        <button
                          onClick={(e) => handleAddToCart(e, product._id)}
                          disabled={isOutOfStock && !isPreBook}
                          title={isPreBook ? "Pre-Book" : "Add to Cart"}
                          className={`w-8 h-8 sm:w-9 sm:h-9 shrink-0 rounded-lg border flex items-center justify-center transition-all ${
                            !isOutOfStock
                              ? "border-[#F77426] text-[#F77426] hover:bg-orange-50 active:scale-95"
                              : isPreBook
                              ? "border-blue-600 text-blue-600 hover:bg-blue-50 active:scale-95"
                              : "border-slate-200 text-slate-300 cursor-not-allowed"
                          }`}
                        >
                          <ShoppingCart className="w-4 h-4" />
                        </button>
                      </div>

                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </motion.div>

        {onLoadMore && visibleProducts < products.length && (
          <div className="mt-12 text-center">
            <button
              onClick={onLoadMore}
              className="rounded-full bg-gradient-to-r from-[#F77426] to-[#e0631a] px-8 py-2.5 text-xs font-black uppercase tracking-wider text-white shadow-md shadow-orange-100 transition-all hover:-translate-y-0.5 hover:shadow-lg"
            >
              Load More Items
            </button>
          </div>
        )}
      </section>
    </>
  );
};

const PopularProduct = () => {
  const { campaignActive } = useFlashSaleStatus();
  const [visibleProducts, setVisibleProducts] = useState(20);

  const showMoreProducts = () => setVisibleProducts((prev) => prev + 30);

  const BASE = import.meta.env.VITE_APP_SERVER_URL;

  const {
    data: productsResponse = [],
    isLoading: queryLoading,
    error,
  } = useQuery({
    queryKey: ["products"],
    queryFn: async () => {
      const response = await fetch(`${BASE}api/products/public?limit=48`);
      if (!response.ok) throw new Error("Network response was not ok");
      return response.json();
    },
    staleTime: 1000 * 60 * 10,
    gcTime: 1000 * 60 * 30,
    refetchOnWindowFocus: false,
  });

  const products = Array.isArray(productsResponse)
    ? productsResponse
    : productsResponse?.items || [];

  if (queryLoading) return <ProductLoader />;

  if (error) {
    return (
      <div className="py-10 text-center font-medium text-rose-500">
        Error loading products: {error.message}
      </div>
    );
  }

  return (
    <ProductGridSection
      title="Popular Products"
      viewMoreTo="/all-product"
      products={products}
      visibleProducts={visibleProducts}
      onLoadMore={showMoreProducts}
      campaignActive={campaignActive}
    />
  );
};

export default PopularProduct;
