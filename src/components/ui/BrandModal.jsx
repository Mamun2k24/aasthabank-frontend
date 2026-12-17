
import React, { useEffect, useState } from "react";

const SERVER_URL = (
  import.meta.env.VITE_APP_SERVER_URL || ""
).replace(/\/+$/, "");

const API_URL = `${SERVER_URL}/api/brands`;

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
];

const MAX_FILE_SIZE = 5 * 1024 * 1024;

// ==========================================
// IMAGE URL HELPER
// ==========================================

const getImageUrl = (logo) => {
  if (!logo) return "";

  // Old ImgBB or external images
  if (
    logo.startsWith("https://") ||
    logo.startsWith("http://")
  ) {
    return logo;
  }

  // New server images
  return `${SERVER_URL}/${logo.replace(/^\/+/, "")}`;
};

const BrandModal = ({
  isOpen,
  onClose,
  mode = "add",
  initialData,
  onSuccess,
}) => {

  // ==========================================
  // STATES
  // ==========================================

  const [name, setName] = useState("");
  const [website, setWebsite] = useState("");
  const [isActive, setIsActive] = useState(true);

  const [logoFile, setLogoFile] = useState(null);
  const [preview, setPreview] = useState("");

  const [errorMessage, setErrorMessage] = useState("");
  const [saving, setSaving] = useState(false);

  // ==========================================
  // INITIALIZE FORM
  // ==========================================

  useEffect(() => {
    if (!isOpen) return;

    setErrorMessage("");
    setSaving(false);
    setLogoFile(null);

    if (mode === "edit" && initialData) {
      setName(initialData.name || "");
      setWebsite(initialData.website || "");
      setIsActive(initialData.isActive ?? true);
      setPreview(getImageUrl(initialData.logo));

    } else {
      setName("");
      setWebsite("");
      setIsActive(true);
      setPreview("");
    }

  }, [isOpen, mode, initialData]);

  // ==========================================
  // CLEANUP LOCAL PREVIEW
  // ==========================================

  useEffect(() => {
    return () => {
      if (preview.startsWith("blob:")) {
        URL.revokeObjectURL(preview);
      }
    };
  }, [preview]);

  // Cleanup when modal closes
  useEffect(() => {
    if (!isOpen) {
      setLogoFile(null);
      setPreview("");
    }
  }, [isOpen]);

  // ==========================================
  // FILE SELECTION
  // ==========================================

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    setErrorMessage("");

    // Validate file format
    if (!ALLOWED_TYPES.includes(file.type)) {
      setErrorMessage(
        "Only JPG, PNG, WEBP, GIF and AVIF images are allowed."
      );

      e.target.value = "";
      return;
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      setErrorMessage(
        "Logo size must not exceed 5MB."
      );

      e.target.value = "";
      return;
    }

    setLogoFile(file);
    setPreview(URL.createObjectURL(file));
  };

  // ==========================================
  // REMOVE SELECTED FILE
  // ==========================================

  const handleRemoveLogo = () => {
    setLogoFile(null);
    setErrorMessage("");

    if (mode === "edit" && initialData?.logo) {
      setPreview(getImageUrl(initialData.logo));
    } else {
      setPreview("");
    }

    const input = document.getElementById(
      "brand-logo-input"
    );

    if (input) input.value = "";
  };

  // ==========================================
  // SUBMIT BRAND
  // ==========================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (saving) return;

    setErrorMessage("");

    if (!SERVER_URL) {
      setErrorMessage("Backend server URL is missing.");
      return;
    }

    if (!name.trim()) {
      setErrorMessage("Brand name is required.");
      return;
    }

    if (mode === "add" && !logoFile) {
      setErrorMessage("Logo file is required.");
      return;
    }

    if (mode === "edit" && !initialData?._id) {
      setErrorMessage("Invalid brand ID.");
      return;
    }

    try {
      setSaving(true);

      const formData = new FormData();

      formData.append("name", name.trim());
      formData.append("website", website.trim());
      formData.append("isActive", String(isActive));

      // Universal upload middleware field
      if (logoFile) {
        formData.append("logo", logoFile);
      }

      let url = API_URL;
      let method = "POST";

      if (mode === "edit") {
        url = `${API_URL}/${initialData._id}`;
        method = "PUT";
      }

      const res = await fetch(url, {
        method,
        body: formData,
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(
          data.message ||
          `Failed to save brand (${res.status})`
        );
      }

      if (!data.brand) {
        throw new Error("Invalid server response.");
      }

      onSuccess?.(data.brand);
      onClose();

    } catch (err) {
      console.error("Brand save error:", err);

      setErrorMessage(
        err.message || "Something went wrong."
      );

    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // CLOSE MODAL
  // ==========================================

  const handleClose = () => {
    if (!saving) {
      onClose();
    }
  };

  if (!isOpen) return null;

  // ==========================================
  // UI
  // ==========================================

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">

      <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">

        {/* Header */}

        <div className="mb-4 flex items-center justify-between">

          <h3 className="text-xl font-semibold text-gray-800">
            {mode === "add" ? "Add Brand" : "Edit Brand"}
          </h3>

          <button
            type="button"
            onClick={handleClose}
            disabled={saving}
            className="rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 disabled:opacity-50"
          >
            ✕
          </button>

        </div>

        {/* Error Message */}

        {errorMessage && (
          <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
            {errorMessage}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="space-y-4"
        >

          {/* Brand Name */}

          <div>

            <label className="mb-1 block text-sm font-medium text-gray-700">
              Brand Name
            </label>

            <input
              type="text"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/40"
              placeholder="e.g. Philips"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={saving}
              required
            />

          </div>

          {/* Logo Upload */}

          <div>

            <label className="mb-1 block text-sm font-medium text-gray-700">
              Logo (Upload)
            </label>

            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-dashed border-gray-300 bg-gray-50 px-3 py-2 text-sm text-gray-600 hover:border-indigo-300 hover:bg-indigo-50 transition">

              <span className="truncate">
                {logoFile
                  ? logoFile.name
                  : "Choose logo image"}
              </span>

              <span className="rounded-lg bg-white px-3 py-1 text-xs font-medium text-gray-700 shadow-sm">
                Browse
              </span>

              <input
                id="brand-logo-input"
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.gif,.avif"
                className="hidden"
                onChange={handleFileChange}
                disabled={saving}
              />

            </label>

            <p className="mt-1 text-[11px] text-gray-400">
              JPG, PNG, WEBP, GIF, AVIF — Max 5MB
            </p>

            {/* Logo Preview */}

            {preview && (

              <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border bg-gray-50 px-3 py-2">

                <div className="flex items-center gap-3">

                  <span className="text-xs text-gray-500">
                    Preview:
                  </span>

                  <div className="flex h-16 w-28 items-center justify-center rounded-md border bg-white p-2">

                    <img
                      src={preview}
                      alt="Brand logo preview"
                      className="max-h-full max-w-full object-contain"
                    />

                  </div>

                </div>

                {logoFile && (

                  <button
                    type="button"
                    onClick={handleRemoveLogo}
                    disabled={saving}
                    className="rounded-md bg-red-50 px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-100 disabled:opacity-50"
                  >
                    Remove
                  </button>

                )}

              </div>

            )}

          </div>

          {/* Website */}

          <div>

            <label className="mb-1 block text-sm font-medium text-gray-700">
              Website (Optional)
            </label>

            <input
              type="text"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/40"
              placeholder="https://brand.com"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              disabled={saving}
            />

          </div>

          {/* Active Toggle */}

          <div className="flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2">

            <span className="text-sm text-gray-700">
              Show on homepage
            </span>

            <button
              type="button"
              role="switch"
              aria-label="Show on homepage"
              aria-checked={isActive}
              onClick={() => setIsActive((prev) => !prev)}
              disabled={saving}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition disabled:opacity-50 ${
                isActive
                  ? "bg-indigo-600"
                  : "bg-gray-300"
              }`}
            >

              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition ${
                  isActive
                    ? "translate-x-5"
                    : "translate-x-1"
                }`}
              />

            </button>

          </div>

          {/* Form Buttons */}

          <div className="mt-2 flex justify-end gap-2">

            <button
              type="button"
              onClick={handleClose}
              disabled={saving}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving
                ? "Saving..."
                : mode === "add"
                  ? "Add Brand"
                  : "Update Brand"}
            </button>

          </div>

        </form>

      </div>

    </div>
  );
};

export default BrandModal;
