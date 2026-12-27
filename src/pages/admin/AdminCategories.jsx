import React, { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import CategoryModal from "./CategoryModal";
import SubcategoryModal from "./SubcategoryModal";
import {
  FiRefreshCw,
  FiPlus,
  FiEdit,
  FiTrash2,
  FiGrid,
  FiLayers,
  FiSearch,
  FiChevronDown,
  FiChevronUp,
  FiFolder,
  FiImage,
} from "react-icons/fi";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

// Local input state keeps typing in one card independent of the other cards.
function HomepageControls({ category, onSave }) {
  const enabled = category.showOnHomepage === true;
  const [savingHomepage, setSavingHomepage] = useState(false);
  const [order, setOrder] = useState(String(category.homepageOrder ?? 0));
  const [limit, setLimit] = useState(String(category.homepageProductLimit ?? 5));

  const save = async (changes) => {
    if (savingHomepage) return;
    setSavingHomepage(true);
    try {
      await onSave(category._id, changes);
    } finally {
      setSavingHomepage(false);
    }
  };

  const saveOptions = () => {
    const newOrder = Number(order);
    const newLimit = Number(limit);
    if (!order.trim() || !Number.isInteger(newOrder) || newOrder < 0 || newOrder > 10000 ||
        !limit.trim() || !Number.isInteger(newLimit) || newLimit < 1 || newLimit > 30) {
      toast.error("Order: 0–10000; product limit: 1–30 (whole numbers).");
      return;
    }
    void save({ homepageOrder: newOrder, homepageProductLimit: newLimit });
  };

  return (
    <div className="mb-4 rounded-xl border border-gray-100 bg-gray-50/70 p-3 space-y-2">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-slate-700">Show on Homepage</p>
          <p className="text-[11px] text-gray-500">Product section only</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label={`Show ${category.name} on homepage`}
          disabled={savingHomepage}
          onClick={() => save({ showOnHomepage: !enabled })}
          className={`relative shrink-0 w-10 h-6 rounded-full transition-colors disabled:opacity-50 ${enabled ? "bg-emerald-500" : "bg-slate-300"}`}
        >
          <span className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${enabled ? "translate-x-4" : "translate-x-0"}`} />
        </button>
      </div>

      {enabled && (
        <>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-[11px] font-medium text-slate-600">
              Display order
              <input type="number" min="0" max="10000" step="1" value={order}
                disabled={savingHomepage} onChange={(e) => setOrder(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs outline-none focus:border-indigo-400" />
            </label>
            <label className="text-[11px] font-medium text-slate-600">
              Product limit
              <input type="number" min="1" max="30" step="1" value={limit}
                disabled={savingHomepage} onChange={(e) => setLimit(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs outline-none focus:border-indigo-400" />
            </label>
          </div>
          <button type="button" onClick={saveOptions} disabled={savingHomepage}
            className="w-full rounded-lg bg-indigo-600 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50">
            {savingHomepage ? "Saving..." : "Save section settings"}
          </button>
        </>
      )}
    </div>
  );
}

const AdminCategories = () => {
  const queryClient = useQueryClient();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [expandedCategories, setExpandedCategories] = useState({});

  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [categoryModalMode, setCategoryModalMode] = useState("add");
  const [editingCategory, setEditingCategory] = useState(null);
  const [categoryFormData, setCategoryFormData] = useState({
    name: "",
    image: null,
    imagePreview: "",
  });

  const [subModalOpen, setSubModalOpen] = useState(false);
  const [subModalMode, setSubModalMode] = useState("add");
  const [selectedParent, setSelectedParent] = useState(null);
  const [editingSubcategory, setEditingSubcategory] = useState(null);
  const [subFormData, setSubFormData] = useState({
    name: "",
    image: null,
    imagePreview: "",
  });

  const [saving, setSaving] = useState(false);

  const API_BASE =
    String(import.meta.env.VITE_APP_SERVER_URL || "http://localhost:5000/").replace(/\/+$/, "") + "/";

  const refreshHomepage = () =>
    queryClient.invalidateQueries({ queryKey: ["homepage-category-sections"] });

  const handleSaveHomepage = async (categoryId, changes) => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_BASE}api/categories/${categoryId}/homepage`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        credentials: "include",
        body: JSON.stringify(changes),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Unable to update homepage settings");

      setCategories((current) => current.map((category) =>
        category._id === categoryId
          ? { ...category, ...result.category, subcategories: category.subcategories }
          : category
      ));
      void refreshHomepage();
      toast.success("Homepage settings updated");
    } catch (error) {
      toast.error(error.message || "Unable to update homepage settings");
    }
  };

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE}api/categories`);
      const data = await res.json();
      setCategories(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error(error);
      toast.error("Failed to load categories");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const toggleExpand = (categoryId) => {
    setExpandedCategories((prev) => ({
      ...prev,
      [categoryId]: !prev[categoryId],
    }));
  };

  const handleImageChange = (e, type) => {
    const file = e.target.files[0];
    if (!file) return;

    const previewUrl = URL.createObjectURL(file);

    if (type === "category") {
      setCategoryFormData((prev) => ({
        ...prev,
        image: file,
        imagePreview: previewUrl,
      }));
    } else {
      setSubFormData((prev) => ({
        ...prev,
        image: file,
        imagePreview: previewUrl,
      }));
    }
  };

  const uploadImage = async (file) => {
    const formData = new FormData();
    formData.append("image", file);

    const response = await fetch(
      "https://api.imgbb.com/1/upload?key=31cbdc0f8e62b64424c515941a8bfd73",
      {
        method: "POST",
        body: formData,
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error("Image upload failed");
    }

    return result.data.url;
  };

  const openAddCategoryModal = () => {
    setCategoryModalMode("add");
    setEditingCategory(null);
    setCategoryFormData({
      name: "",
      image: null,
      imagePreview: "",
    });
    setCategoryModalOpen(true);
  };

  const openEditCategoryModal = (category) => {
    setCategoryModalMode("edit");
    setEditingCategory(category);
    setCategoryFormData({
      name: category.name || "",
      image: null,
      imagePreview: category.image || "",
    });
    setCategoryModalOpen(true);
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();

    if (!categoryFormData.name.trim()) {
      toast.error("Category name is required");
      return;
    }

    if (!categoryFormData.imagePreview && !categoryFormData.image) {
      toast.error("Category image is required");
      return;
    }

    setSaving(true);

    try {
      let finalImageUrl = categoryFormData.imagePreview;

      if (categoryFormData.image) {
        finalImageUrl = await uploadImage(categoryFormData.image);
      }

      const payload = {
        categoryName: categoryFormData.name.trim(),
        image: finalImageUrl,
      };

      let url = `${API_BASE}api/categories`;
      let method = "POST";

      if (categoryModalMode === "edit" && editingCategory) {
        url = `${API_BASE}api/categories/${editingCategory._id}`;
        method = "PUT";
      }

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to save category");
      }

      toast.success(
        categoryModalMode === "add"
          ? "Category added successfully"
          : "Category updated successfully"
      );

      setCategoryModalOpen(false);
      fetchCategories();
      void refreshHomepage();
    } catch (error) {
      console.error(error);
      toast.error(error.message || "Failed to save category");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCategory = async (category) => {
    if (
      !window.confirm(
        `Are you sure you want to delete "${category.name}" category?`
      )
    ) {
      return;
    }

    try {
      const response = await fetch(`${API_BASE}api/categories/${category._id}`, {
        method: "DELETE",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Delete failed");
      }

      toast.success("Category deleted successfully");
      fetchCategories();
      void refreshHomepage();
    } catch (error) {
      console.error(error);
      toast.error(error.message || "Failed to delete category");
    }
  };

  const openAddSubcategoryModal = (parentCategory) => {
    setSubModalMode("add");
    setSelectedParent(parentCategory);
    setEditingSubcategory(null);
    setSubFormData({
      name: "",
      image: null,
      imagePreview: "",
    });
    setSubModalOpen(true);
  };

  const openEditSubcategoryModal = (parentCategory, subcategory) => {
    setSubModalMode("edit");
    setSelectedParent(parentCategory);
    setEditingSubcategory(subcategory);
    setSubFormData({
      name: subcategory.name || "",
      image: null,
      imagePreview: subcategory.image || "",
    });
    setSubModalOpen(true);
  };

  const handleSaveSubcategory = async (e) => {
    e.preventDefault();

    if (!subFormData.name.trim()) {
      toast.error("Subcategory name is required");
      return;
    }

    if (!subFormData.imagePreview && !subFormData.image) {
      toast.error("Subcategory image is required");
      return;
    }

    if (!selectedParent?._id) {
      toast.error("Parent category is missing");
      return;
    }

    setSaving(true);

    try {
      let finalImageUrl = subFormData.imagePreview;

      if (subFormData.image) {
        finalImageUrl = await uploadImage(subFormData.image);
      }

      const payload = {
        categoryName: subFormData.name.trim(),
        image: finalImageUrl,
        parent: selectedParent._id,
      };

      let url = `${API_BASE}api/categories/subcategory`;
      let method = "POST";

      if (subModalMode === "edit" && editingSubcategory) {
        url = `${API_BASE}api/categories/${editingSubcategory._id}`;
        method = "PUT";
      }

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to save subcategory");
      }

      toast.success(
        subModalMode === "add"
          ? "Subcategory added successfully"
          : "Subcategory updated successfully"
      );

      setSubModalOpen(false);
      fetchCategories();
      void refreshHomepage();
    } catch (error) {
      console.error(error);
      toast.error(error.message || "Failed to save subcategory");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSubcategory = async (subcategoryId) => {
    if (!window.confirm("Are you sure you want to delete this subcategory?")) {
      return;
    }

    try {
      const response = await fetch(`${API_BASE}api/categories/${subcategoryId}`, {
        method: "DELETE",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Delete failed");
      }

      toast.success("Subcategory deleted successfully");
      fetchCategories();
      void refreshHomepage();
    } catch (error) {
      console.error(error);
      toast.error(error.message || "Failed to delete subcategory");
    }
  };

  const filteredCategories = useMemo(() => {
    const keyword = searchTerm.trim().toLowerCase();

    if (!keyword) return categories;

    return categories.filter((cat) => {
      const matchCategory =
        cat.name?.toLowerCase().includes(keyword) ||
        cat.slug?.toLowerCase().includes(keyword);

      const matchSubcategory = cat.subcategories?.some(
        (sub) =>
          sub.name?.toLowerCase().includes(keyword) ||
          sub.slug?.toLowerCase().includes(keyword)
      );

      return matchCategory || matchSubcategory;
    });
  }, [categories, searchTerm]);

  const totalSubcategories = useMemo(() => {
    return categories.reduce(
      (acc, cat) => acc + (cat.subcategories?.length || 0),
      0
    );
  }, [categories]);

  const CategoryCard = ({ category }) => {
    const isExpanded = expandedCategories[category._id];
    const subcategories = category.subcategories || [];

    return (
      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm hover:shadow-lg transition-all duration-300">
        <div className="relative h-40 overflow-hidden">
          <img
            src={category.image}
            alt={category.name}
            className="w-full h-full object-cover"
          />

          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />

          <div className="absolute bottom-0 left-0 right-0 p-4">
            <h3 className="text-white text-xl font-bold">{category.name}</h3>
            <p className="text-white/80 text-xs">Slug: {category.slug}</p>
          </div>

          <button
            onClick={() => openAddSubcategoryModal(category)}
            className="absolute top-3 right-3 bg-white/95 backdrop-blur text-indigo-600 text-sm font-semibold px-3 py-1.5 rounded-full shadow flex items-center gap-1 hover:bg-indigo-50 transition"
          >
            <FiPlus className="text-xs" />
            Add Sub
          </button>
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between mb-4">
            <button
              onClick={() => openEditCategoryModal(category)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              <FiEdit />
              Edit Category
            </button>

            <button
              onClick={() => handleDeleteCategory(category)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-rose-500 hover:text-rose-600"
            >
              <FiTrash2 />
              Delete
            </button>
          </div>

          <HomepageControls category={category} onSave={handleSaveHomepage} />

          <div
            className="flex items-center justify-between cursor-pointer mb-3"
            onClick={() => toggleExpand(category._id)}
          >
            <div className="flex items-center gap-2">
              <FiFolder className="text-indigo-400 text-sm" />
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                Subcategories
              </span>
              <span className="bg-gray-100 text-gray-700 text-xs rounded-full px-2 py-0.5">
                {subcategories.length}
              </span>
            </div>

            {isExpanded ? (
              <FiChevronUp className="text-gray-400" />
            ) : (
              <FiChevronDown className="text-gray-400" />
            )}
          </div>

          {isExpanded && (
            <div className="space-y-3 mt-3 max-h-80 overflow-y-auto custom-scroll">
              {subcategories.length === 0 ? (
                <div className="text-center py-8 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                  <FiImage className="text-gray-300 text-3xl mx-auto mb-2" />
                  <p className="text-sm text-gray-400">No subcategories yet</p>

                  <button
                    onClick={() => openAddSubcategoryModal(category)}
                    className="mt-2 text-xs text-indigo-600 font-medium hover:text-indigo-700"
                  >
                    + Add first subcategory
                  </button>
                </div>
              ) : (
                subcategories.map((sub) => (
                  <div
                    key={sub._id}
                    className="flex items-center justify-between gap-3 p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition group"
                  >
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <img
                        src={sub.image}
                        alt={sub.name}
                        className="w-10 h-10 rounded-lg object-cover border border-gray-200"
                      />

                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-gray-800 text-sm truncate">
                          {sub.name}
                        </p>
                        <p className="text-xs text-gray-500 truncate">
                          {sub.slug}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 opacity-70 group-hover:opacity-100 transition">
                      <button
                        onClick={() => openEditSubcategoryModal(category, sub)}
                        className="w-8 h-8 rounded-lg bg-white text-indigo-600 hover:bg-indigo-50 flex items-center justify-center transition shadow-sm"
                        title="Edit"
                      >
                        <FiEdit className="text-sm" />
                      </button>

                      <button
                        onClick={() => handleDeleteSubcategory(sub._id)}
                        className="w-8 h-8 rounded-lg bg-white text-rose-500 hover:bg-rose-50 flex items-center justify-center transition shadow-sm"
                        title="Delete"
                      >
                        <FiTrash2 className="text-sm" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {!isExpanded && subcategories.length > 0 && (
            <div className="mt-3 space-y-2">
              {subcategories.slice(0, 2).map((sub) => (
                <div
                  key={sub._id}
                  className="flex items-center gap-2 p-2 rounded-lg bg-gray-50"
                >
                  <img
                    src={sub.image}
                    alt={sub.name}
                    className="w-8 h-8 rounded-lg object-cover"
                  />

                  <span className="text-sm font-medium text-gray-700">
                    {sub.name}
                  </span>
                </div>
              ))}

              {subcategories.length > 2 && (
                <button
                  onClick={() => toggleExpand(category._id)}
                  className="text-xs text-indigo-600 font-medium flex items-center gap-1 mt-1"
                >
                  + {subcategories.length - 2} more
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="p-4 lg:p-6 bg-gradient-to-br from-gray-50 to-white min-h-screen">
      <div className="mb-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold mb-3">
              <FiLayers />
              Category & Subcategory Management
            </div>

            <h1 className="text-2xl lg:text-3xl font-bold text-gray-900">
              Categories Overview
            </h1>

            <p className="text-sm text-gray-500 mt-1">
              Manage categories and subcategories from admin panel
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={openAddCategoryModal}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 transition"
            >
              <FiPlus />
              Add Category
            </button>

            <button
              onClick={fetchCategories}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 transition"
            >
              <FiRefreshCw />
              Refresh
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">
          <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center text-indigo-600">
                <FiGrid />
              </div>

              <div>
                <p className="text-xs text-gray-500">Total Categories</p>
                <p className="text-2xl font-bold text-gray-900">
                  {categories.length}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center text-indigo-600">
                <FiLayers />
              </div>

              <div>
                <p className="text-xs text-gray-500">Total Subcategories</p>
                <p className="text-2xl font-bold text-gray-900">
                  {totalSubcategories}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-4">
          <div className="relative">
            <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />

            <input
              type="text"
              placeholder="Search categories or subcategories..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full h-12 pl-11 pr-4 rounded-xl border border-gray-200 bg-white focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 outline-none transition"
            />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-white rounded-2xl border border-gray-200 overflow-hidden"
            >
              <div className="h-40 bg-gray-100 animate-pulse" />
              <div className="p-5 space-y-3">
                <div className="h-5 bg-gray-100 rounded w-2/3 animate-pulse" />
                <div className="h-4 bg-gray-100 rounded w-1/2 animate-pulse" />
                <div className="h-20 bg-gray-100 rounded-xl animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredCategories.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-gray-300">
          <FiImage className="text-5xl text-gray-300 mx-auto mb-4" />

          <h3 className="text-xl font-semibold text-gray-700">
            No results found
          </h3>

          <p className="text-gray-400 text-sm mt-1">
            {searchTerm
              ? "Try a different search term"
              : "No categories available"}
          </p>

          {!searchTerm && (
            <button
              onClick={openAddCategoryModal}
              className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 transition"
            >
              <FiPlus />
              Add First Category
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCategories.map((category) => (
            <CategoryCard key={category._id} category={category} />
          ))}
        </div>
      )}

      <CategoryModal
        open={categoryModalOpen}
        mode={categoryModalMode}
        formData={categoryFormData}
        setFormData={setCategoryFormData}
        saving={saving}
        onClose={() => setCategoryModalOpen(false)}
        onSubmit={handleSaveCategory}
        onImageChange={handleImageChange}
      />

      <SubcategoryModal
        open={subModalOpen}
        mode={subModalMode}
        selectedParent={selectedParent}
        formData={subFormData}
        setFormData={setSubFormData}
        saving={saving}
        onClose={() => setSubModalOpen(false)}
        onSubmit={handleSaveSubcategory}
        onImageChange={handleImageChange}
      />

      <ToastContainer position="top-right" autoClose={2000} />
    </div>
  );
};

export default AdminCategories;
