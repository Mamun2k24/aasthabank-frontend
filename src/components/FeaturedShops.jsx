import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiArrowRight,
  FiShoppingBag,
  FiRefreshCw,
  FiShield,
} from "react-icons/fi";

const API_URL = String(
  import.meta.env.VITE_APP_SERVER_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

/* ================= ASSET URL ================= */

const getAssetUrl = (path) => {
  if (!path) return "";

  const value = String(path).trim();

  if (/^(https?:|data:|blob:)/i.test(value)) {
    return value;
  }

  return value.startsWith("/")
    ? `${API_URL}${value}`
    : `${API_URL}/${value}`;
};

/* ================= INITIALS ================= */

const getInitials = (name = "Shop") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("");

/* ================= SHOP IMAGE ================= */

function StoreImage({ src, name, banner = false }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const url = getAssetUrl(src);

  if (url && !failed) {
    return (
      <img
        src={url}
        alt={banner ? "" : name}
        loading="lazy"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover"
      />
    );
  }

  if (banner) {
    return (
      <div className="flex h-full items-center justify-center">
        <FiShoppingBag className="text-5xl text-white/30" />
      </div>
    );
  }

  return (
    <div className="
      flex h-full w-full items-center justify-center
      bg-gradient-to-br from-[#153B79] to-[#E65602]
      text-xl font-bold text-white
    ">
      {getInitials(name)}
    </div>
  );
}

/* ================= STORE CARD ================= */

function StoreCard({ shop }) {
  const rating = Number(shop.ratingAverage || 0);
  const reviews = Number(shop.ratingCount || 0);
  const products = Number(shop.productCount || 0);

  return (
    <Link
      to={`/shop/${encodeURIComponent(shop.slug)}`}
      aria-label={`Visit ${shop.shopName}`}
      className="
        group relative flex h-full flex-col
        overflow-hidden rounded-2xl
        border border-slate-200/80 bg-white
        shadow-sm transition-all duration-300
        hover:-translate-y-1.5
        hover:border-orange-200
        hover:shadow-xl hover:shadow-slate-200/70
      "
    >
      {/* BANNER */}

      <div className="
        relative h-24 overflow-hidden
        bg-gradient-to-br from-[#102D63]
        via-[#294F91] to-[#E65602]
        sm:h-32
      ">

        <StoreImage
          src={shop.banner}
          name={shop.shopName}
          banner
        />

        <div className="
          absolute inset-0
          bg-gradient-to-t from-black/35
          to-transparent
        " />

        {/* VERIFIED */}

        <div className="
          absolute right-2.5 top-2.5
          flex items-center gap-1
          rounded-full border border-white/30
          bg-white/95 px-2 py-1
          text-[9px] font-bold text-emerald-700
          shadow-sm sm:right-3 sm:top-3 sm:text-[10px]
        ">
          <FiShield size={11} />
          VERIFIED
        </div>
      </div>

      {/* CONTENT */}

      <div className="
        relative flex flex-1 flex-col
        px-2.5 pb-3 sm:px-4 sm:pb-4
      ">

        {/* LOGO */}

        <div className="
          -mt-8 mb-2 flex h-[62px] w-[62px]
          items-center justify-center overflow-hidden
          rounded-2xl border-[3px] border-white
          bg-white shadow-md sm:-mt-10
          sm:h-[76px] sm:w-[76px]
        ">
          <StoreImage
            src={shop.logo}
            name={shop.shopName}
          />
        </div>

        {/* NAME */}

        <h3 className="
          line-clamp-1 text-sm font-bold
          text-slate-900 transition-colors
          group-hover:text-[#E65602]
          sm:text-base
        ">
          {shop.shopName}
        </h3>

        {/* DESCRIPTION */}

        {shop.description && (
          <p className="
            mt-1 line-clamp-2 min-h-8
            text-[10px] leading-4 text-slate-500
            sm:text-xs sm:leading-5
          ">
            {shop.description}
          </p>
        )}

        {/* RATING */}

        <div className="
          mt-2 flex items-center gap-1.5
          text-[10px] sm:text-xs
        ">
          <FiShoppingBag
            className="fill-amber-400 text-amber-400"
          />

          {reviews > 0 ? (
            <>
              <span className="font-bold text-slate-800">
                {rating.toFixed(1)}
              </span>

              <span className="text-slate-400">
                ({reviews} reviews)
              </span>
            </>
          ) : (
            <span className="text-slate-500">
              New Store
            </span>
          )}
        </div>

        {/* PRODUCT COUNT */}

        <div className="
          mt-3 flex items-center justify-between
          border-t border-slate-100 pt-3
        ">
          <div className="
            flex items-center gap-1.5
            text-[10px] font-medium text-slate-600
            sm:text-xs
          ">
            <FiShoppingBag className="text-[#E65602]" />
            {products.toLocaleString("en-BD")} Products
          </div>

          <span className="
            text-[10px] font-semibold text-slate-400
            sm:text-xs
          ">
            Explore
          </span>
        </div>

        {/* CTA */}

        <div className="
          mt-3 flex items-center justify-between
          rounded-lg bg-[#FFF3EA]
          px-2.5 py-2 text-xs font-bold
          text-[#E65602]
          transition-all duration-300
          group-hover:bg-[#E65602]
          group-hover:text-white
          sm:px-3 sm:py-2.5
        ">
          Visit Store

          <FiArrowRight
            className="
              transition-transform duration-300
              group-hover:translate-x-1
            "
          />
        </div>
      </div>
    </Link>
  );
}

/* ================= SKELETON ================= */

function StoreSkeleton() {
  return (
    <div className="
      overflow-hidden rounded-2xl
      border border-slate-200 bg-white
    ">
      <div className="
        h-24 animate-pulse bg-slate-200 sm:h-32
      " />

      <div className="p-3 sm:p-4">
        <div className="
          -mt-8 mb-3 h-16 w-16 rounded-2xl
          border-4 border-white bg-slate-200
        " />

        <div className="
          h-4 w-3/4 animate-pulse rounded bg-slate-200
        " />

        <div className="
          mt-4 h-3 w-1/2 animate-pulse rounded bg-slate-100
        " />

        <div className="
          mt-5 h-9 animate-pulse rounded-lg bg-slate-100
        " />
      </div>
    </div>
  );
}

/* ================= MAIN COMPONENT ================= */

export default function FeaturedShops() {
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    const fetchShops = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `${API_URL}/api/shops/public?page=1&limit=12`,
          { signal: controller.signal }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data?.message || "Unable to load stores"
          );
        }

        setShops(
          Array.isArray(data?.items)
            ? data.items.filter((shop) => shop?.slug)
            : []
        );
      } catch (err) {
        if (err.name === "AbortError") return;

        setError(
          err.message || "Unable to load seller stores"
        );
        setShops([]);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchShops();

    return () => controller.abort();
  }, [retry]);

  return (
    <section className="
      w-full bg-white py-8 sm:py-11
    ">
      <div className="
        mx-auto max-w-[1440px]
        px-3 sm:px-6 lg:px-8
      ">

        {/* SECTION HEADER */}

        <div className="
          mb-6 flex flex-col gap-3
          sm:mb-8 sm:flex-row
          sm:items-end sm:justify-between
        ">
          <div>
            <div className="
              mb-2 flex items-center gap-2
            ">
              <span className="
                h-1 w-7 rounded-full bg-[#E65602]
              " />

              <span className="
                text-[10px] font-bold
                tracking-[0.22em] text-[#590398]
                sm:text-xs
              ">
                SELLER MARKETPLACE
              </span>
            </div>

            <h2 className="
              text-2xl font-extrabold
              tracking-tight text-[#102D63]
              sm:text-3xl lg:text-4xl
            ">
              Discover Our{" "}
              <span className="text-[#E65602]">
                Stores
              </span>
            </h2>

            <p className="
              mt-2 max-w-xl text-xs
              leading-6 text-slate-500
              sm:text-sm
            ">
              Explore trusted seller stores and
              discover products from your
              favourite shops.
            </p>
          </div>

          {!loading && !error && shops.length > 0 && (
            <div className="
              inline-flex w-fit items-center gap-2
              rounded-full border border-slate-200
              bg-slate-50 px-3 py-2
              text-xs font-semibold text-slate-600
            ">
              <FiShoppingBag className="text-[#E65602]" />
              {shops.length} Stores
            </div>
          )}
        </div>

        {/* LOADING */}

        {loading && (
          <div className="
            grid grid-cols-2 gap-3
            sm:grid-cols-3 sm:gap-5
            lg:grid-cols-4
          ">
            {Array.from({ length: 8 }).map((_, i) => (
              <StoreSkeleton key={i} />
            ))}
          </div>
        )}

        {/* ERROR */}

        {!loading && error && (
          <div className="
            rounded-2xl border border-red-100
            bg-red-50 p-7 text-center
          ">
            <p className="text-sm text-red-600">
              {error}
            </p>

            <button
              onClick={() => setRetry((v) => v + 1)}
              className="
                mt-4 rounded-lg bg-[#E65602]
                px-5 py-2 text-sm font-bold
                text-white hover:bg-orange-700
              "
            >
              <FiRefreshCw className="mr-2 inline" />
              Try Again
            </button>
          </div>
        )}

        {/* STORES GRID */}

        {!loading && !error && shops.length > 0 && (
          <div className="
            grid grid-cols-2 gap-3
            sm:grid-cols-3 sm:gap-5
            lg:grid-cols-4
          ">
            {shops.map((shop) => (
              <StoreCard
                key={shop._id}
                shop={shop}
              />
            ))}
          </div>
        )}

        {/* EMPTY STATE */}

        {!loading && !error && shops.length === 0 && (
          <div className="
            rounded-2xl border border-dashed
            border-slate-300 bg-slate-50
            px-5 py-12 text-center
          ">
            <FiShoppingBag className="
  mx-auto text-4xl text-slate-300
"/>

            <h3 className="
              mt-4 font-bold text-slate-800
            ">
              No Stores Available Yet
            </h3>

            <p className="
              mt-2 text-sm text-slate-500
            ">
              Seller stores will appear here
              when they are approved.
            </p>
          </div>
        )}

        {/* BOTTOM DECORATION */}

        {!loading && !error && shops.length > 0 && (
          <div className="
            mt-7 flex items-center justify-center
          ">
            <div className="
              h-1 w-12 rounded-full bg-[#E65602]
            " />
          </div>
        )}
      </div>
    </section>
  );
}
