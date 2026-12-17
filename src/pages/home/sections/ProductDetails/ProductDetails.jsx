import React, { useEffect, useMemo, useState } from "react";
import { FaStar, FaRegStar, FaWhatsapp, FaPhoneAlt, FaArrowLeft } from "react-icons/fa";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import Slider from "react-slick";
import "./productDetails.css";
import { useLoaderData, useNavigate, useLocation } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import RelatedProduct from "../RelatedProduct";
import useCart from "../../../../hooks/useCart";
import { useUser } from "../../../../hooks/userContext";
import { useMutation } from "@tanstack/react-query";
import Swal from "sweetalert2";
import axios from "axios";
import DealsOffer from "../../../../components/DealsOffer";
import { addRecentlyViewed } from "../../../../utils/recentlyViewed";
import ProductReviews from "../../../../components/reviews/ProductReviews";
import { splitToBullets } from "../../../../utils/splitToBullets";
import { getGuestId } from "../../../../hooks/guest";
import { trackPixel } from "../../../../utils/metaPixel";

/* ---------- helpers ---------- */
const money = (n) => `৳ ${Number(n || 0).toLocaleString()}`;
const getYouTubeId = (value) => {
  const raw = String(value || "").trim();
  if (!raw) return "";
  try {
    const url = new URL(raw);
    const host = url.hostname.replace(/^www\./, "").toLowerCase();
    let id = "";
    if (host === "youtu.be") id = url.pathname.split("/").filter(Boolean)[0] || "";
    else if (["youtube.com", "m.youtube.com", "youtube-nocookie.com"].includes(host)) {
      if (url.pathname === "/watch") id = url.searchParams.get("v") || "";
      else if (/^\/(embed|shorts|live)\/[^/]+/.test(url.pathname)) id = url.pathname.split("/")[2] || "";
    }
    return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : "";
  } catch { return ""; }
};

const isHex = (s) =>
  typeof s === "string" && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(s);

export default function ProductDetails() {
  const [activeTab, setActiveTab] = useState("description");
  const [selectedSize, setSelectedSize] = useState(null);
  const [selectedColor, setSelectedColor] = useState(null);
  const [selectedChest, setSelectedChest] = useState(null);
  const [selectedWaist, setSelectedWaist] = useState(null);
  const [quantity, setQuantity] = useState(1);

  const qc = useQueryClient();
  const API = import.meta.env.VITE_APP_SERVER_URL;

  const product = useLoaderData();
  const navigate = useNavigate();
  const location = useLocation();
  const [, refetchCart] = useCart();
  const { user } = useUser();
  const userId = user?.id;
  const guestId = getGuestId();

  const handleGoBack = () => {
    if (window.history.state && window.history.state.idx > 0) {
      navigate(-1);
    } else {
      navigate("/");
    }
  };

  const {
    _id,
    sku,
    productName,
    brand,
    price = 0,
    discount = 0,
    flashSale,
    ratings = 0,
    status,
    stock,
    categoryName,
    details = "",
    longDetails = "",
    productImage = [],
    productVideo = "",
    sizeWeight = [],
    color = [],
    chest = [],
    waist = [],
    preBook = {},
  } = product || {};

  // Fix: Force Instant Scroll Reset on Route Change or Page Back
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [_id, location.pathname]);

  useEffect(() => {
    if (product?._id) addRecentlyViewed(product);
  }, [product?._id]);

  useEffect(() => {
    if (!_id) return;

    trackPixel("ViewContent", {
      content_name: productName,
      content_ids: [_id],
      content_type: "product",
      value: Number(finalPrice) || 0,
      currency: "BDT",
    });
  }, [_id]);

  useEffect(() => {
    if (!_id) return;

    qc.prefetchQuery({
      queryKey: ["reviews", _id],
      queryFn: async () => {
        const res = await axios.get(`${API}api/reviews/product/${_id}`);
        return res.data;
      },
      staleTime: 1000 * 60 * 5,
    });
  }, [_id, qc]);

  const finalPrice = useMemo(() => {
    if (flashSale?.enabled) {
      return Number(flashSale.salePrice || price);
    }

    return Math.max(0, Number(price) - Number(discount || 0));
  }, [price, discount, flashSale]);

  const sizes = useMemo(
    () =>
      Array.isArray(sizeWeight)
        ? sizeWeight.filter((x) => x?.size).map((x) => x.size)
        : [],
    [sizeWeight],
  );

  useEffect(() => {
    if (sizes.length === 1) {
      setSelectedSize(sizes[0]);
    }
  }, [sizes]);

  const chestSizes = useMemo(
    () =>
      Array.isArray(chest)
        ? chest.filter((x) => x?.size).map((x) => x.size)
        : [],
    [chest],
  );

  const waistSizes = useMemo(
    () =>
      Array.isArray(waist)
        ? waist.filter((x) => x?.size).map((x) => x.size)
        : [],
    [waist],
  );

  const specs = useMemo(() => {
    const rows = [];
    if (brand) rows.push(["Brand", brand]);
    if (sku) rows.push(["SKU", sku]);
    if (categoryName) rows.push(["Category", categoryName]);
    if (typeof stock === "number")
      rows.push(["Stock", stock > 0 ? `${stock} pcs` : "Out of stock"]);
    if (status) rows.push(["Status", status.replace(/_/g, " ")]);
    if (sizes.length) rows.push(["Available Sizes", sizes.join(", ")]);
    if (chestSizes.length) rows.push(["Chest", chestSizes.join(", ")]);
    if (waistSizes.length) rows.push(["Waist", waistSizes.join(", ")]);
    if (Array.isArray(color) && color.length) {
      rows.push([
        "Colors",
        color.map((c, i) => (
          <span key={i} className="inline-flex items-center gap-1 mr-2">
            <span className="text-slate-700">{isHex(c) ? "" : c}</span>
            <span
              className="inline-block w-3.5 h-3.5 rounded-full border border-slate-200"
              title={c}
              style={{ background: c }}
            />
          </span>
        )),
      ]);
    }
    return rows;
  }, [
    brand,
    sku,
    categoryName,
    stock,
    status,
    sizes,
    chestSizes,
    waistSizes,
    color,
  ]);

  const { mutate: addToCart } = useMutation({
    mutationFn: async (payload) => {
      const res = await axios.post(
        `${import.meta.env.VITE_APP_SERVER_URL}api/cart`,
        payload,
      );
      return res.data;
    },
    onSuccess: () => {
      refetchCart();
      Swal.fire({
        icon: "success",
        title: "Added to Cart",
        text: "Product has been added to your cart!",
      });
    },
    onError: () =>
      toast.error("Failed to add product to cart. Please try again."),
  });

  const ensureSelections = () => {
    if (sizes.length > 1 && !selectedSize) {
      toast.error("দয়া করে সাইজ নির্বাচন করুন");
      return false;
    }

    if (chestSizes.length > 1 && !selectedChest) {
      toast.error("দয়া করে বুকের মাপ নির্বাচন করুন");
      return false;
    }

    if (waistSizes.length > 1 && !selectedWaist) {
      toast.error("দয়া করে কোমরের মাপ নির্বাচন করুন");
      return false;
    }

    if (color.length > 1 && !selectedColor) {
      toast.error("দয়া করে রং নির্বাচন করুন");
      return false;
    }

    return true;
  };

  const isPreBook = preBook?.enabled === true && preBook?.closed !== true;
  const preBookAvailable =
    preBook?.limit > 0 ? preBook.limit > (preBook.bookedCount || 0) : true;
  const inStock = typeof stock === "number" ? stock > 0 : true;

  const handleAddToCart = () => {
    if (isPreBook) {
      toast.info("Pre-book product direct checkout করুন");
      return;
    }

    if (!inStock) {
      toast.error("এই প্রোডাক্টটি স্টকে নেই");
      return;
    }

    if (!ensureSelections()) return;

    trackPixel("AddToCart", {
      content_name: productName,
      content_ids: [_id],
      content_type: "product",
      value: Number(finalPrice) * quantity,
      currency: "BDT",
      num_items: quantity,
    });

    addToCart({
      userId: user?.id || null,
      guestId: !user ? guestId : null,
      productId: _id,
      quantity,
      selectedSize,
      selectedChest,
      selectedWaist,
      selectedColor,
    });
  };

  const handleBuyNowClick = () => {
    if (!inStock && !isPreBook) {
      toast.error("এই প্রোডাক্টটি স্টকে নেই");
      return;
    }

    if (!ensureSelections()) return;

    trackPixel("InitiateCheckout", {
      value: Number(finalPrice) * quantity,
      currency: "BDT",
      content_ids: [_id],
      content_type: "product",
      num_items: quantity,
    });

    navigate("/buy-checkout", {
      state: {
        productDetails: {
          userId: user?.id || null,
          guestId: !user ? guestId : null,
          productId: _id,
          quantity,
          selectedSize,
          selectedChest,
          selectedWaist,
          selectedColor,
          price: finalPrice,
          productImage,
          productName,
          orderType: isPreBook ? "pre_book" : "regular",
        },
      },
    });
  };

  const phoneNumber = "01635129195";
  const whatsappNumber = "8801635129195";

  const handleWhatsAppOrder = () => {
    if (!ensureSelections()) return;

    const message = `Hello, I want to order this product:
Product: ${productName}
SKU: ${sku || "N/A"}
Price: ${money(finalPrice)}
Quantity: ${quantity}
Size: ${selectedSize || "N/A"}
Chest: ${selectedChest || "N/A"}
Waist: ${selectedWaist || "N/A"}
Color: ${selectedColor || "N/A"}`;

    window.open(
      `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`,
      "_blank",
    );
  };

  const handleCallOrder = () => {
    window.location.href = `tel:${phoneNumber}`;
  };

  const videoId = useMemo(() => getYouTubeId(productVideo), [productVideo]);
  const galleryItems = useMemo(
    () => [
      ...(Array.isArray(productImage)
        ? productImage.filter(Boolean).map((src) => ({ type: "image", src }))
        : []),
      ...(videoId ? [{ type: "video", videoId }] : []),
    ],
    [productImage, videoId]
  );

  const settings = {
    customPaging: (i) => {
      const item = galleryItems[i];
      return item?.type === "video" ? (
        <a className="kroy-gallery-video-thumb" aria-label="Watch product video">
          <img
            src={`https://img.youtube.com/vi/${item.videoId}/mqdefault.jpg`}
            alt="Product video thumbnail"
          />
          <span className="kroy-gallery-play">▶</span>
        </a>
      ) : (
        <a>
          <img
            className="w-full h-full object-cover"
            src={item?.src}
            alt={`Product thumbnail ${i + 1}`}
          />
        </a>
      );
    },
    dots: galleryItems.length > 1,
    dotsClass: "slick-dots slick-thumb",
    infinite: galleryItems.length > 1,
    speed: 450,
    slidesToShow: 1,
    slidesToScroll: 1,
    adaptiveHeight: false,
  };

  const highlightPairs = useMemo(() => {
    const wanted = new Set(["Brand", "SKU", "Category", "Stock"]);
    return specs.filter(([k]) => wanted.has(k)).slice(0, 4);
  }, [specs]);

  return (
    <>
      <div className="bg-gradient-to-br from-slate-50 via-white to-slate-50 pb-20 sm:pb-0">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10 py-5 sm:py-8 lg:py-10">
          
          <button
            onClick={handleGoBack}
            type="button"
            className="flex items-center gap-2 text-slate-700 hover:text-slate-900 font-medium mb-4 cursor-pointer transition-all"
          >
            <FaArrowLeft size={18} />
            <span>ফিরে যান</span>
          </button>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10">
            {/* Gallery */}
            <div className="lg:col-span-6 xl:col-span-5">
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                <div className="relative">
                  <div className="absolute z-10 top-3 left-3 flex gap-2">
                    {flashSale?.enabled && (
                      <span className="rounded-full bg-red-600 text-white text-xs font-bold px-3 py-1">
                        Save {money(flashSale.discountAmount)}
                      </span>
                    )}
                    {isPreBook && (
                      <span className="rounded-full bg-blue-600 text-white text-xs font-bold px-3 py-1">
                        Pre Book
                      </span>
                    )}
                    {!inStock && !isPreBook && (
                      <span className="rounded-full bg-rose-600 text-white text-xs font-bold px-3 py-1">
                        Out of stock
                      </span>
                    )}
                  </div>

                  <div className="p-3 sm:p-4">
                    {galleryItems.length > 0 ? (
                      <Slider {...settings}>
                        {galleryItems.map((item, idx) => (
                          <div key={`${item.type}-${idx}`} className="px-1 sm:px-2">
                            {item.type === "video" ? (
                              <div className="w-full aspect-square overflow-hidden rounded-xl bg-black">
                                <iframe
                                  title={`${productName || "Product"} video`}
                                  src={`https://www.youtube-nocookie.com/embed/${item.videoId}?rel=0`}
                                  className="h-full w-full"
                                  loading="lazy"
                                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                  allowFullScreen
                                  referrerPolicy="strict-origin-when-cross-origin"
                                />
                              </div>
                            ) : (
                              <img
                                className="w-full aspect-square object-contain rounded-xl bg-slate-50"
                                src={item.src}
                                alt={`Product ${idx + 1}`}
                                loading={idx === 0 ? "eager" : "lazy"}
                              />
                            )}
                          </div>
                        ))}
                      </Slider>
                    ) : (
                      <div className="w-full aspect-square rounded-xl bg-slate-50 flex items-center justify-center text-slate-400">
                        Product image unavailable
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {details && (
                <p className="mt-4 text-sm text-slate-700 leading-relaxed lg:hidden">
                  {details}
                </p>
              )}
            </div>

            {/* Right Info */}
            <div className="lg:col-span-6 xl:col-span-7">
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 sm:p-6 lg:p-7">
                <div className="flex flex-col gap-2">
                  <h1 className="text-xl sm:text-2xl lg:text-3xl font-semibold tracking-tight text-slate-900 leading-snug">
                    {productName}
                  </h1>
                </div>

                {/* Price & Stock Badge in One Line */}
                <div className="mt-3 flex items-center gap-3 flex-wrap">
                  <div className="text-2xl sm:text-3xl font-bold text-red-600">
                    {money(finalPrice)}
                  </div>

                  {flashSale?.enabled && (
                    <>
                      <div className="text-base sm:text-lg font-semibold text-slate-400 line-through">
                        {money(price)}
                      </div>

                      <span className="bg-red-500 text-white text-xs font-bold px-2 py-1 rounded">
                        -{flashSale.discountPercent}%
                      </span>
                    </>
                  )}

                  {!flashSale?.enabled && discount > 0 && (
                    <div className="text-base sm:text-lg font-semibold text-slate-400 line-through">
                      {money(price)}
                    </div>
                  )}

                  <div className="flex items-center">
                    {isPreBook ? (
                      <span className="inline-flex items-center rounded-full bg-blue-50 text-blue-700 text-xs font-semibold px-2.5 py-1">
                        Pre Book Available
                      </span>
                    ) : inStock ? (
                      <span className="inline-flex items-center rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold px-2.5 py-1">
                        In stock
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-full bg-rose-50 text-rose-700 text-xs font-semibold px-2.5 py-1">
                        Out of stock
                      </span>
                    )}
                  </div>
                </div>

                {/* Expected Delivery */}
                {isPreBook && (
                  <div className="mt-4 rounded-lg bg-blue-50 p-3">
                    <p className="text-sm font-semibold text-blue-800">
                      This product is available for pre-book.
                    </p>
                    {preBook.expectedDeliveryDate && (
                      <p className="text-sm text-blue-700 mt-1">
                        Expected Delivery:{" "}
                        {new Date(
                          preBook.expectedDeliveryDate,
                        ).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                )}

                {/* Highlights */}
                {highlightPairs.length > 0 && (
                  <div className="mt-5">
                    <p className="text-sm font-semibold text-slate-900 mb-2">
                      Highlights
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {highlightPairs.map(([k, v], i) => {
                        const isStockLabel = k === "Stock";
                        const stockOut =
                          typeof v === "string" &&
                          v.toLowerCase().includes("out");
                        const chipClass =
                          isStockLabel && stockOut
                            ? "border-rose-200 bg-rose-50 text-rose-700"
                            : "border-slate-200 bg-slate-50 text-slate-700";

                        return (
                          <span
                            key={i}
                            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs sm:text-sm ${chipClass}`}
                          >
                            <span className="text-slate-500">{k}:</span>
                            <span className="font-semibold text-slate-900">
                              {Array.isArray(v) ? v : v}
                            </span>
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}

                {details && (
                  <p className="mt-4 text-sm text-slate-700 leading-relaxed hidden lg:block">
                    {details}
                  </p>
                )}

                {/* options */}
                <div className="mt-6 space-y-5">
                  {/* Colors */}
                  {Array.isArray(color) && color.length > 0 && (
                    <div>
                      <p className="text-sm font-semibold text-slate-800">
                        রং নির্বাচন করুন
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2.5">
                        {color.map((c, i) => {
                          const active = selectedColor === c;
                          return (
                            <button
                              key={i}
                              type="button"
                              onClick={() => setSelectedColor(c)}
                              title={c}
                              className={`h-8 w-8 rounded-full border transition
                                ${
                                  active
                                    ? "ring-2 ring-blue-500 ring-offset-2 border-transparent"
                                    : "border-slate-200 hover:scale-105"
                                }`}
                              style={{ backgroundColor: c }}
                            />
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Sizes */}
                  {sizes.length > 0 && (
                    <div>
                      <p className="text-sm font-semibold text-slate-800">
                        সাইজ নির্বাচন করুন
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {sizes.map((sz) => {
                          const active = selectedSize === sz;
                          return (
                            <button
                              key={sz}
                              type="button"
                              onClick={() => setSelectedSize(sz)}
                              className={`px-4 py-2 rounded-xl text-sm font-semibold border transition
                                ${
                                  active
                                    ? "bg-slate-900 text-white border-slate-900"
                                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                                }`}
                            >
                              {sz}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                  {chestSizes.length > 0 && (
                    <div>
                      <p className="text-sm font-semibold text-slate-800">
                        বুকের মাপ নির্বাচন করুন
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {chestSizes.map((sz) => {
                          const active = selectedChest === sz;
                          return (
                            <button
                              key={sz}
                              type="button"
                              onClick={() => setSelectedChest(sz)}
                              className={`px-4 py-2 rounded-xl text-sm font-semibold border transition
                                ${
                                  active
                                    ? "bg-slate-900 text-white border-slate-900"
                                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                                }`}
                            >
                              {sz}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                  {waistSizes.length > 0 && (
                    <div>
                      <p className="text-sm font-semibold text-slate-800">
                        কোমরের মাপ নির্বাচন করুন
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {waistSizes.map((sz) => {
                          const active = selectedWaist === sz;
                          return (
                            <button
                              key={sz}
                              type="button"
                              onClick={() => setSelectedWaist(sz)}
                              className={`px-4 py-2 rounded-xl text-sm font-semibold border transition
                                ${
                                  active
                                    ? "bg-slate-900 text-white border-slate-900"
                                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                                }`}
                            >
                              {sz}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Quantity (Aligned in One Line) */}
                  <div className="flex items-center gap-4">
                    <p className="text-sm font-semibold text-slate-800">
                      Quantity:
                    </p>
                    <div className="inline-flex items-center rounded-md border border-slate-200 overflow-hidden bg-white">
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        className="w-9 h-9 grid place-items-center bg-slate-50 text-lg font-bold text-slate-800 hover:bg-slate-100 transition"
                        aria-label="Decrease quantity"
                      >
                        −
                      </button>
                      <input
                        type="number"
                        value={quantity}
                        onChange={(e) =>
                          setQuantity(
                            Math.max(1, parseInt(e.target.value) || 1),
                          )
                        }
                        className="w-16 h-9 text-center outline-none border-x border-slate-200 text-slate-900 font-semibold"
                      />
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => q + 1)}
                        className="w-9 h-9 grid place-items-center bg-slate-50 text-sm font-bold text-slate-800 hover:bg-slate-100 transition"
                        aria-label="Increase quantity"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>

                {/* Actions (desktop/tablet) */}
                <div className="mt-7 hidden sm:grid grid-cols-2 gap-3">
                  {isPreBook ? (
                    <button
                      onClick={handleBuyNowClick}
                      disabled={!preBookAvailable}
                      className={`col-span-2 px-4 py-3 rounded-md font-semibold text-white transition ${
                        preBookAvailable
                          ? "bg-blue-600 hover:bg-blue-700"
                          : "bg-gray-400 cursor-not-allowed opacity-95"
                      }`}
                    >
                      {preBookAvailable ? "Pre Book Now" : "Pre-book Limit Reached"}
                    </button>
                  ) : (
                    <>
                      <button
                        onClick={handleAddToCart}
                        disabled={!inStock}
                        className={`px-4 py-3 rounded-md font-semibold text-white transition ${
                          inStock
                            ? "bg-orange-500 hover:bg-orange-600"
                            : "bg-gray-400 cursor-not-allowed opacity-95"
                        }`}
                      >
                        {inStock ? "Add to Cart" : "Out of Stock"}
                      </button>

                      <button
                        onClick={handleBuyNowClick}
                        disabled={!inStock}
                        className={`px-4 py-3 rounded-md font-semibold text-white transition ${
                          inStock
                            ? "bg-[#91333b] hover:bg-[#9B434B]"
                            : "bg-gray-400 cursor-not-allowed opacity-95"
                        }`}
                      >
                        {inStock ? "Buy Now" : "Unavailable"}
                      </button>
                    </>
                  )}

                  {/* WhatsApp */}
                  <button
                    onClick={handleWhatsAppOrder}
                    disabled={!inStock && !isPreBook}
                    className={`px-4 py-3 rounded-md font-semibold text-white transition flex items-center justify-center gap-2 ${
                      inStock || isPreBook
                        ? "bg-green-600 hover:bg-green-700"
                        : "bg-gray-400 cursor-not-allowed opacity-95"
                    }`}
                  >
                    <FaWhatsapp />
                    {inStock || isPreBook ? "Order On WhatsApp" : "Unavailable"}
                  </button>

                  {/* Call */}
                  <button
                    onClick={handleCallOrder}
                    disabled={!inStock && !isPreBook}
                    className={`px-4 py-3 rounded-md font-semibold text-white transition flex items-center justify-center gap-2 ${
                      inStock || isPreBook
                        ? "bg-blue-900 hover:bg-blue-800"
                        : "bg-gray-400 cursor-not-allowed opacity-95"
                    }`}
                  >
                    <FaPhoneAlt />
                    {inStock || isPreBook ? "Call For Order" : "Unavailable"}
                  </button>
                </div>

                <p className="mt-4 text-xs text-slate-500 sm:hidden">
                  টিপস: চেকআউট করার আগে প্রয়োজনীয় অপশনগুলো নির্বাচন করুন।
                </p>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="mt-8 bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="flex flex-wrap gap-2 p-3 sm:p-4 border-b border-slate-100 bg-slate-50">
              {[
                { key: "description", label: "Description" },
                { key: "additional", label: "Specifications" },
              ].map((t) => {
                const active = activeTab === t.key;
                return (
                  <button
                    key={t.key}
                    onClick={() => setActiveTab(t.key)}
                    className={`px-4 py-2 rounded text-sm font-semibold transition
            ${
              active
                ? "bg-[#9B434B] text-white"
                : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
            }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            <div className="p-4 sm:p-6 text-slate-700 text-sm sm:text-base leading-7">
              {activeTab === "description" && (
                <>
                  {longDetails ? (
                    <div className="rounded-xl">
                      <h4 className="mb-3 text-sm font-semibold text-slate-900">
                        Product Description
                      </h4>

                      <div
                        className="prose max-w-none"
                        dangerouslySetInnerHTML={{ __html: longDetails }}
                      />
                    </div>
                  ) : (
                    <p className="mb-4 text-slate-500">
                      No description available.
                    </p>
                  )}
                </>
              )}

              {activeTab === "additional" &&
                (specs.length ? (
                  <div className="overflow-x-auto">
                    <table className="min-w-[420px] w-full border border-slate-200 rounded-xl overflow-hidden">
                      <tbody>
                        {specs.map(([label, value], i) => (
                          <tr
                            key={i}
                            className="border-b last:border-0 border-slate-200"
                          >
                            <th className="w-48 text-left bg-slate-50 px-3 py-3 font-semibold text-slate-700">
                              {label}
                            </th>
                            <td className="px-3 py-3 text-slate-800">
                              {Array.isArray(value) ? value : value}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-slate-500">No additional information.</p>
                ))}

              {activeTab === "reviews" && <ProductReviews productId={_id} />}
            </div>
          </div>
        </div>

        {/* Mobile sticky action bar */}
        <div className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200 shadow-lg">
          <div className="px-3 py-3">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-xs text-slate-500">Total</p>
                <h3 className="text-lg font-bold text-slate-900">
                  {money(finalPrice)}
                </h3>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {isPreBook ? (
                <button
                  onClick={handleBuyNowClick}
                  disabled={!preBookAvailable}
                  className={`col-span-2 py-3 rounded-md font-semibold text-white transition text-sm ${
                    preBookAvailable
                      ? "bg-blue-600 hover:bg-blue-700"
                      : "bg-gray-400 cursor-not-allowed opacity-90"
                  }`}
                >
                  {preBookAvailable ? "Pre Book Now" : "Pre-book Limit Reached"}
                </button>
              ) : (
                <>
                  <button
                    onClick={handleAddToCart}
                    disabled={!inStock}
                    className={`py-3 rounded-md font-semibold text-white transition text-sm ${
                      inStock
                        ? "bg-orange-500 hover:bg-orange-600"
                        : "bg-gray-400 cursor-not-allowed opacity-90"
                    }`}
                  >
                    {inStock ? "Add to Cart" : "Out of Stock"}
                  </button>

                  <button
                    onClick={handleBuyNowClick}
                    disabled={!inStock}
                    className={`py-3 rounded-md font-semibold text-white transition text-sm ${
                      inStock
                        ? "bg-[#9D4249] hover:bg-[#9D4249]/90"
                        : "bg-gray-400 cursor-not-allowed opacity-90"
                    }`}
                  >
                    {inStock ? "Buy Now" : "Unavailable"}
                  </button>
                </>
              )}

              <button
                onClick={handleWhatsAppOrder}
                disabled={!inStock && !isPreBook}
                className={`py-3 rounded-md font-semibold text-white transition text-sm flex items-center justify-center gap-2 ${
                  inStock || isPreBook
                    ? "bg-green-600 hover:bg-green-700"
                    : "bg-gray-400 cursor-not-allowed opacity-90"
                }`}
              >
                <FaWhatsapp />
                {inStock || isPreBook ? "WhatsApp" : "Unavailable"}
              </button>

              <button
                onClick={handleCallOrder}
                disabled={!inStock && !isPreBook}
                className={`py-3 rounded-md font-semibold text-white transition text-sm flex items-center justify-center gap-2 ${
                  inStock || isPreBook
                    ? "bg-indigo-700 hover:bg-indigo-800"
                    : "bg-gray-400 cursor-not-allowed opacity-90"
                }`}
              >
                <FaPhoneAlt />
                {inStock || isPreBook ? "Call" : "Unavailable"}
              </button>
            </div>
          </div>
        </div>

      </div>

      <div>
        <RelatedProduct categoryName={categoryName} excludeId={_id} />
        <ToastContainer />
      </div>
    </>
  );
}