import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { useQueryClient } from "@tanstack/react-query";

import {
  Image,
  Plus,
  Trash2,
  Eye,
  Search,
  SlidersHorizontal,
  UploadCloud,
  Grid,
  CheckCircle,
  X,
  FileImage,
  Server,
  HardDrive,
} from "lucide-react";

import DeleteModal from "../components/ui/DeleteModal";

export default function BannerStudio() {
  const queryClient = useQueryClient();
  const refreshHero = () => queryClient.invalidateQueries({ queryKey: ["hero-banners"] });
  // =========================================
  // API CONFIGURATION
  // =========================================

  const SERVER_URL = (
    import.meta.env.VITE_APP_SERVER_URL || ""
  ).replace(/\/+$/, "");

  const API_BASE = `${SERVER_URL}/api`;

  // =========================================
  // STATES
  // =========================================

  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [selectedTitle, setSelectedTitle] = useState("");

  const [title, setTitle] = useState("");
  const [position, setPosition] = useState("main");
  const [to, setTo] = useState("");
  const [updatingId, setUpdatingId] = useState(null);
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");

  const [posting, setPosting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [searchTerm, setSearchTerm] = useState("");

  // =========================================
  // IMAGE URL HANDLER
  // Supports old ImgBB + new server images
  // =========================================

  const getBannerImageUrl = (imageUrl) => {
    if (!imageUrl) return "/placeholder.png";

    // Old ImgBB or other external image URLs
    if (
      imageUrl.startsWith("http://") ||
      imageUrl.startsWith("https://") ||
      imageUrl.startsWith("data:")
    ) {
      return imageUrl;
    }

    // New server uploaded images
    return `${SERVER_URL}/${imageUrl.replace(/^\/+/, "")}`;
  };

  // =========================================
  // FETCH BANNERS
  // =========================================

  const fetchBanners = async () => {
    if (!SERVER_URL) {
      setError("Backend server URL is missing.");
      setLoading(false);
      return;
    }

    try {
      setError("");

      const response = await axios.get(
        `${API_BASE}/banners`
      );

      setBanners(
        Array.isArray(response.data)
          ? response.data
          : []
      );
    } catch (err) {
      console.error("Fetch banners error:", err);

      setError(
        err.response?.data?.message ||
        "Failed to load banners."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBanners();
  }, []);

  // =========================================
  // PREVIEW URL CLEANUP
  // =========================================

  useEffect(() => {
    return () => {
      if (previewUrl?.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  // =========================================
  // FILE SELECTION
  // =========================================

  const handleFileChange = (e) => {
    const selectedFile = e.target.files?.[0];

    if (!selectedFile) return;

    setMessage("");
    setError("");

    const allowedTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
];

    if (!allowedTypes.includes(selectedFile.type)) {
      setError(
        "Only JPG, PNG, WEBP and GIF images are allowed."
      );

      e.target.value = "";
      return;
    }

    if (selectedFile.size > 5 * 1024 * 1024) {
      setError("Image size must be less than 5MB.");

      e.target.value = "";
      return;
    }

    setFile(selectedFile);

    setPreviewUrl(
      URL.createObjectURL(selectedFile)
    );
  };

  // =========================================
  // CLEAR FORM
  // =========================================

  const handleClear = () => {
    setTitle("");
    setPosition("main");
    setTo("");
    setFile(null);
    setPreviewUrl("");
    setMessage("");
    setError("");

    const input = document.getElementById(
      "banner-image-input"
    );

    if (input) input.value = "";
  };

  // =========================================
  // UPLOAD BANNER TO HOSTINGER SERVER
  // =========================================

  const handlePost = async (e) => {
    e.preventDefault();

    if (!file) {
      setError("Please select an image first.");
      return;
    }

    setPosting(true);
    setMessage("");
    setError("");

    try {
      const formData = new FormData();

      formData.append("title", title.trim());
      formData.append("image", file);
      formData.append("position", position);
      formData.append("to", to.trim());

      await axios.post(
        `${API_BASE}/banners`,
        formData
      );

      handleClear();

      setMessage(
        "Banner successfully uploaded to server!"
      );

      await fetchBanners();
      refreshHero();

    } catch (err) {
      console.error("Banner upload error:", err);

      setError(
        err.response?.data?.message ||
        "Failed to upload banner. Please try again."
      );
    } finally {
      setPosting(false);
    }
  };

  // =========================================
  // DELETE MODAL
  // =========================================

  const updateBannerPlacement = async (banner, changes) => {
    setUpdatingId(banner._id);
    setError("");
    setMessage("");
    try {
      const { data } = await axios.patch(`${API_BASE}/banners/${banner._id}`, changes);
      setBanners((previous) => previous.map((item) => item._id === banner._id ? data.banner : item));
      setMessage("Banner updated successfully.");
      refreshHero();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update banner.");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteClick = (id, bannerTitle) => {
    setSelectedId(id);

    setSelectedTitle(
      bannerTitle || "Untitled Banner"
    );

    setIsModalOpen(true);
  };

  // =========================================
  // CONFIRM DELETE
  // Server file + MongoDB record deletion
  // =========================================

  const handleConfirmDelete = async () => {
    if (!selectedId || deleting) return;

    setDeleting(true);
    setMessage("");
    setError("");

    try {
      await axios.delete(
        `${API_BASE}/banners/${selectedId}`
      );

      setBanners((previous) =>
        previous.filter(
          (banner) => banner._id !== selectedId
        )
      );

      refreshHero();
      setMessage(
        "Banner deleted successfully from server."
      );

      setIsModalOpen(false);
      setSelectedId(null);
      setSelectedTitle("");

    } catch (err) {
      console.error("Delete banner error:", err);

      setError(
        err.response?.data?.message ||
        "Failed to delete banner."
      );

    } finally {
      setDeleting(false);
    }
  };

  // =========================================
  // SEARCH FILTER
  // =========================================

  const filteredBanners = useMemo(() => {
    const search = searchTerm.toLowerCase().trim();

    return banners.filter((banner) =>
      (banner.title || "")
        .toLowerCase()
        .includes(search)
    );
  }, [banners, searchTerm]);

  // =========================================
  // STATISTICS
  // =========================================

  const totalBanners = banners.length;

  const activeBanners = banners.length;

  const serverBanners = banners.filter(
    (banner) =>
      banner.imageUrl?.startsWith("/uploads/banners/")
  ).length;

  const externalBanners =
    totalBanners - serverBanners;

  // =========================================
  // DATE FORMAT
  // =========================================

  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    return new Date(date).toLocaleDateString(
      "en-GB",
      {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }
    );
  };

  // =========================================
  // UI
  // =========================================

  return (
    <div className="px-1 p-2 bg-slate-50 min-h-screen w-full font-sans text-slate-800 relative">

      {/* HEADER */}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">

        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Banner Studio
          </h1>

          <p className="text-sm text-slate-500">
            Create, manage and organize your homepage banners.
          </p>
        </div>

        <button
          onClick={() =>
            document
              .getElementById("post-aside")
              ?.scrollIntoView({
                behavior: "smooth",
              })
          }
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-md shadow-indigo-100 transition-all text-sm font-semibold"
        >
          <Plus className="w-4 h-4" />
          New Banner
        </button>

      </div>

      {/* ALERT MESSAGES */}

      {message && (
        <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 font-medium flex items-center gap-2">
          <CheckCircle className="w-4 h-4" />
          {message}
        </div>
      )}

      {error && (
        <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 font-medium flex items-center gap-2">
          <X className="w-4 h-4" />
          {error}
        </div>
      )}

      {/* STATISTICS */}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">

        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Total Banners
            </p>

            <h3 className="text-2xl font-bold text-slate-800 mt-1">
              {totalBanners}
            </h3>

            <p className="text-xs text-slate-400 mt-1">
              All banners
            </p>
          </div>

          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
            <Grid className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Active Banners
            </p>

            <h3 className="text-2xl font-bold text-emerald-600 mt-1">
              {activeBanners}
            </h3>

            <p className="text-xs text-emerald-500 mt-1">
              Available banners
            </p>
          </div>

          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
            <CheckCircle className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Server Hosted
            </p>

            <h3 className="text-2xl font-bold text-slate-800 mt-1">
              {serverBanners}
            </h3>

            <p className="text-xs text-emerald-600 mt-1">
              Local storage
            </p>
          </div>

          <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
            <Server className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              External Images
            </p>

            <h3 className="text-2xl font-bold text-slate-800 mt-1">
              {externalBanners}
            </h3>

            <p className="text-xs text-slate-400 mt-1">
              Existing ImgBB images
            </p>
          </div>

          <div className="p-3 bg-sky-50 text-sky-600 rounded-xl">
            <HardDrive className="w-5 h-5" />
          </div>
        </div>

      </div>

      {/* MAIN LAYOUT */}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

        {/* CREATE BANNER */}

        <aside
          id="post-aside"
          className="lg:col-span-4 bg-white border border-slate-100 rounded-2xl p-6 shadow-sm space-y-5"
        >

          <div>
            <h3 className="text-base font-bold text-slate-800">
              Create New Banner
            </h3>

            <p className="text-xs text-slate-400">
              Upload banner artwork directly to your server.
            </p>
          </div>

          <form
            onSubmit={handlePost}
            className="space-y-4"
          >

            {/* IMAGE UPLOAD */}

            <div>

              <label className="group flex flex-col items-center justify-center border-2 border-dashed border-slate-200 bg-slate-50 rounded-2xl p-6 text-center cursor-pointer min-h-[180px] hover:border-indigo-500 hover:bg-white transition-all relative overflow-hidden">

                {previewUrl ? (
                  <>
                    <img
                      src={previewUrl}
                      alt="Banner Preview"
                      className="w-full h-full absolute inset-0 object-cover"
                    />

                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleClear();
                      }}
                      className="absolute top-2 right-2 p-1.5 bg-black/60 hover:bg-black/80 text-white rounded-full transition-colors z-10"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </>
                ) : (
                  <div className="space-y-2 flex flex-col items-center">

                    <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center shadow-sm">
                      <UploadCloud className="w-5 h-5" />
                    </div>

                    <p className="text-xs font-bold text-slate-700">
                      Select your banner image
                    </p>

                    <p className="text-[11px] text-slate-400">
                      Click to browse
                    </p>

                    <p className="text-[10px] text-slate-400">
                      JPG, PNG, WEBP, GIF, AVIF (Max 5MB)
                      <br />
                      {position === "side" ? "Recommended: 800 × 450px" : "Recommended: 1920 × 900px for split layout"}
                    </p>

                  </div>
                )}

                <input
                  id="banner-image-input"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                  className="hidden"
                  onChange={handleFileChange}
                />

              </label>

            </div>

            {/* TITLE */}

            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase tracking-wider">
                Banner Title (Optional)
              </label>

              <input
                type="text"
                value={title}
                onChange={(e) =>
                  setTitle(e.target.value)
                }
                maxLength={150}
                placeholder="e.g. Winter Sale 2026"
                className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-indigo-500 bg-slate-50/50 focus:bg-white transition-all"
              />
            </div>

            <div className="space-y-3">
              <div>
                <label htmlFor="banner-position" className="block text-xs font-bold text-slate-500 mb-1.5">Banner Position</label>
                <select id="banner-position" value={position} onChange={(e) => setPosition(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm bg-white">
                  <option value="main">Main Slider (Left)</option>
                  <option value="side">Right Side Banner (Top)</option>
                </select>
                <p className="text-[11px] text-slate-500 mt-1">Newest right-side banner is displayed.</p>
              </div>
              <div>
                <label htmlFor="banner-destination" className="block text-xs font-bold text-slate-500 mb-1.5">Click Destination (Optional)</label>
                <input id="banner-destination" type="text" value={to} onChange={(e) => setTo(e.target.value)}
                  placeholder="/all-product or https://..." maxLength={2048}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm" />
              </div>
            </div>

            {/* STORAGE INFORMATION */}

            <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-3 flex items-start gap-2">
              <Server className="w-4 h-4 text-indigo-600 mt-0.5" />

              <div>
                <p className="text-xs font-bold text-indigo-700">
                  Server Storage
                </p>

                <p className="text-[10px] text-indigo-500 mt-1">
                  Images will be saved directly to your backend uploads folder.
                </p>
              </div>
            </div>

            {/* BUTTONS */}

            <div className="grid grid-cols-3 gap-2 pt-2">

              <button
                type="button"
                onClick={handleClear}
                disabled={posting}
                className="col-span-1 border border-slate-200 text-slate-600 rounded-xl text-xs font-bold py-3 hover:bg-slate-50 transition-colors disabled:opacity-50"
              >
                Clear
              </button>

              <button
                type="submit"
                disabled={posting || !file}
                className="col-span-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white font-bold text-xs py-3 rounded-xl shadow-md transition-colors"
              >
                {posting
                  ? "Uploading..."
                  : "Upload & Publish"}
              </button>

            </div>

          </form>

        </aside>

        {/* BANNER GALLERY */}

        <section className="lg:col-span-8 space-y-4">

          {/* GALLERY HEADER */}

          <div className="bg-white p-4 border border-slate-100 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">

            <div>
              <h3 className="text-base font-bold text-slate-800">
                Banner Gallery

                <span className="text-slate-400 text-xs font-bold ml-1">
                  ({banners.length})
                </span>
              </h3>

              <p className="text-xs text-slate-400 font-medium">
                Manage your uploaded homepage banners.
              </p>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">

              <div className="relative w-full sm:w-48">

                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />

                <input
                  type="text"
                  placeholder="Search banners..."
                  value={searchTerm}
                  onChange={(e) =>
                    setSearchTerm(e.target.value)
                  }
                  className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 bg-slate-50/50 rounded-xl focus:outline-none focus:border-indigo-500"
                />

              </div>

              <button
                type="button"
                onClick={fetchBanners}
                className="flex items-center gap-1 px-3 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-bold bg-white hover:bg-slate-50"
              >
                <SlidersHorizontal className="w-3 h-3" />
                Refresh
              </button>

            </div>

          </div>

          {/* LOADING */}

          {loading ? (

            <div className="bg-white border border-slate-100 rounded-2xl p-12 text-center text-slate-400 shadow-sm font-medium">

              <div className="animate-spin rounded-full h-7 w-7 border-b-2 border-indigo-600 mx-auto mb-3"></div>

              Loading banners...

            </div>

          ) : (

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-2 gap-5">

              {filteredBanners.map((banner) => (

                <div
                  key={banner._id}
                  className="bg-white border border-slate-100 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow group flex flex-col justify-between"
                >

                  {/* BANNER IMAGE */}

                  <div className="relative h-44 bg-slate-100 overflow-hidden flex items-center justify-center">

                    <img
                      src={getBannerImageUrl(
                        banner.imageUrl
                      )}
                      alt={banner.title || "Banner"}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.015]"
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src =
                          "/placeholder.png";
                      }}
                    />

                    {/* STATUS */}

                    <div className="absolute top-3 left-3 bg-emerald-500 text-white font-bold text-[9px] px-2 py-0.5 rounded-md uppercase shadow-sm tracking-wider">
                      Active
                    </div>

                    {/* STORAGE TYPE */}

                    <div className="absolute top-3 right-3 bg-black/60 backdrop-blur-sm text-white text-[9px] font-bold px-2 py-1 rounded-md flex items-center gap-1">

                      {banner.imageUrl?.startsWith(
                        "/uploads/banners/"
                      ) ? (
                        <>
                          <Server className="w-3 h-3" />
                          SERVER
                        </>
                      ) : (
                        <>
                          <Image className="w-3 h-3" />
                          EXTERNAL
                        </>
                      )}

                    </div>

                    {/* IMAGE PREVIEW */}

                    <button
                      type="button"
                      onClick={() =>
                        window.open(
                          getBannerImageUrl(
                            banner.imageUrl
                          ),
                          "_blank",
                          "noopener,noreferrer"
                        )
                      }
                      className="absolute bottom-3 right-3 bg-black/60 backdrop-blur-sm text-white text-[10px] font-bold px-3 py-2 rounded-lg flex items-center gap-1 hover:bg-black/80"
                    >
                      <Eye className="w-3 h-3" />
                      View Image
                    </button>

                  </div>

                  {/* BANNER DETAILS */}

                  <div className="p-4 flex items-center justify-between gap-3 bg-white border-t border-slate-50">

                    <div className="min-w-0">

                      <h4 className="text-xs font-black text-slate-800 truncate">
                        {banner.title ||
                          "Untitled Artwork Banner"}
                      </h4>

                      <div className="mt-2 space-y-1">
                        <select aria-label={`Position of ${banner.title || "banner"}`} value={banner.position === "side" ? "side" : "main"}
                          disabled={updatingId !== null}
                          onChange={(e) => updateBannerPlacement(banner, { position: e.target.value })}
                          className="max-w-full text-xs border border-slate-200 rounded-lg px-2 py-1.5 bg-white">
                          <option value="main">Main Slider</option>
                          <option value="side">Right Side Banner</option>
                        </select>
                        <button type="button" disabled={updatingId !== null}
                          onClick={() => {
                            const link = window.prompt("Click destination (leave blank for default)", banner.to || "");
                            if (link !== null) updateBannerPlacement(banner, { to: link.trim() });
                          }} className="block text-xs font-semibold text-indigo-600 hover:underline">
                          Edit click link
                        </button>
                      </div>
                      <p className="text-[10px] text-slate-400 font-semibold mt-1">
                        Uploaded:{" "}
                        {formatDate(
                          banner.uploadedAt
                        )}
                      </p>

                    </div>

                    {/* DELETE */}

                    <div className="flex items-center gap-1.5 shrink-0">

                      <button
                        type="button"
                        onClick={() =>
                          handleDeleteClick(
                            banner._id,
                            banner.title
                          )
                        }
                        className="p-2 bg-slate-50 border border-slate-100 text-slate-400 hover:text-rose-600 rounded-xl hover:bg-rose-50 transition-colors"
                        title="Delete Banner"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>

                    </div>

                  </div>

                </div>

              ))}

              {/* EMPTY STATE */}

              {filteredBanners.length === 0 && (

                <div className="col-span-full bg-white border border-slate-100 rounded-2xl p-12 text-center text-slate-400 font-medium shadow-sm">

                  <FileImage className="w-8 h-8 text-slate-300 mx-auto mb-2" />

                  {searchTerm
                    ? "No banners found matching your search."
                    : "No banners uploaded yet."}

                </div>

              )}

            </div>

          )}

        </section>

      </div>

      {/* DELETE CONFIRMATION MODAL */}

      <DeleteModal
        isOpen={isModalOpen}
        title={selectedTitle}
        onClose={() => {
          if (!deleting) {
            setIsModalOpen(false);
          }
        }}
        onConfirm={handleConfirmDelete}
      />

    </div>
  );
}
