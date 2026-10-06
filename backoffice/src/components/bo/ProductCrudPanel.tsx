"use client";

import { useCallback, useEffect, useState } from "react";
import { X, Save, Archive, ArchiveRestore, Star, ChevronUp, ChevronDown, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import StatusPill from "@/components/ui/StatusPill";
import {
  createProduct,
  getProductDetail,
  patchProduct,
  archiveProduct,
  unarchiveProduct,
  uploadProductImages,
  patchProductImage,
  deleteProductImage,
  type ProductDetail,
  type ProductDetailImage,
  type ProductWritePayload,
} from "@/lib/products";
import Image from "next/image";
import { listTags, CATEGORY_LABELS, type ProductTagItem, type ProductTagCategory } from "@/lib/tags";
import { usePermissions } from "@/hooks/usePermissions";
import { mediaUrl } from "@/lib/urls";
import { useCurrency } from "@/contexts/CurrencyContext";

const TAG_CATEGORIES: ProductTagCategory[] = ["water_type", "species", "depth_current", "color"];

export function ProductCrudPanel({
  isOpen,
  createMode,
  productId,
  onClose,
  onSave,
}: {
  isOpen: boolean;
  createMode: boolean;
  productId: number | null;
  onClose: () => void;
  onSave: () => void;
}) {
  const { formatCents } = useCurrency();
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    slug: "",
    description: "",
    price_cents: 0,
    is_active: true,
    is_published: false,
    is_limited_drop: false,
    weight_grams: 500,
    sku: "",
    vat_rate: 21,
    initial_stock_quantity: 0,
  });
  const [imageUploading, setImageUploading] = useState(false);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [uploadPhase, setUploadPhase] = useState<"idle" | "creating" | "uploading">("idle");

  const [allTags, setAllTags] = useState<ProductTagItem[]>([]);
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>([]);
  const { can } = usePermissions();
  const canViewTags = can("bo.view_product_tags");
  const canManageTags = can("bo.manage_product_tags");

  const loadProduct = useCallback(async (id: number) => {
    setIsLoading(true);
    setApiError(null);
    const { status, data } = await getProductDetail(id);
    if (status === 200 && data) {
      setProduct(data);
      setFormData({
        name: data.name,
        slug: data.slug,
        description: data.description || "",
        price_cents: data.price_cents,
        is_active: data.is_active,
        is_published: data.is_published ?? false,
        is_limited_drop: data.is_limited_drop ?? false,
        weight_grams: data.weight_grams,
        sku: data.sku || "",
        vat_rate: data.vat_rate ?? 21,
        initial_stock_quantity: 0,
      });
      setSelectedTagIds(data.tags?.map((t) => t.id) ?? []);
    } else {
      setApiError("Failed to load product");
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    queueMicrotask(() => {
      if (canViewTags) {
        listTags().then(({ data }) => setAllTags(data?.results ?? []));
      }
      if (createMode) {
        setProduct(null);
        setFormData({
          name: "",
          slug: "",
          description: "",
          price_cents: 0,
          is_active: true,
          is_published: false,
          is_limited_drop: false,
          weight_grams: 500,
          sku: "",
          vat_rate: 21,
          initial_stock_quantity: 0,
        });
        setSelectedTagIds([]);
        setPendingFiles([]);
        setApiError(null);
        setUploadPhase("idle");
        return;
      }
      if (productId) loadProduct(productId);
    });
  }, [isOpen, createMode, productId, loadProduct, canViewTags]);

  const clearPendingAndClose = () => {
    setPendingFiles([]);
    setUploadPhase("idle");
    onClose();
  };

  const handleCreate = async () => {
    if (!formData.name.trim()) {
      setApiError("Name is required");
      return;
    }
    const slug = formData.slug.trim() || formData.name.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
    const filesToUpload = [...pendingFiles];
    setIsSaving(true);
    setApiError(null);
    setUploadPhase("creating");
    const { status, data } = await createProduct({
      name: formData.name.trim(),
      slug,
      description: formData.description,
      price_cents: formData.price_cents >= 0 ? formData.price_cents : 0,
      is_active: formData.is_active,
      is_published: formData.is_published,
      is_limited_drop: formData.is_limited_drop,
      weight_grams: formData.weight_grams >= 0 ? formData.weight_grams : 500,
      sku: formData.sku.trim() || null,
      vat_rate: [0, 9, 21].includes(formData.vat_rate) ? formData.vat_rate : 21,
      ...(formData.initial_stock_quantity > 0 ? { initial_stock_quantity: formData.initial_stock_quantity } : {}),
      ...(selectedTagIds.length > 0 ? { tag_ids: selectedTagIds } : {}),
    });
    if (status !== 201 || !data?.id) {
      setApiError(data && typeof data === "object" && "detail" in data ? String((data as { detail: unknown }).detail) : "Create failed");
      setIsSaving(false);
      setUploadPhase("idle");
      return;
    }
    if (filesToUpload.length > 0) {
      setUploadPhase("uploading");
      const { status: upStatus, errorDetail: upError } = await uploadProductImages(data.id, filesToUpload);
      if (upStatus !== 201) {
        setApiError(upError || "Product created, but image upload failed. Open the product to retry.");
      }
    }
    setPendingFiles([]);
    setUploadPhase("idle");
    setIsSaving(false);
    onSave();
    onClose();
  };

  const handlePatch = async () => {
    if (!productId) return;
    setIsSaving(true);
    setApiError(null);
    const payload: ProductWritePayload = {
      name: formData.name.trim(),
      slug: formData.slug.trim(),
      description: formData.description,
      price_cents: formData.price_cents >= 0 ? formData.price_cents : undefined,
      is_active: formData.is_active,
      is_published: formData.is_published,
      is_limited_drop: formData.is_limited_drop,
      weight_grams: formData.weight_grams >= 0 ? formData.weight_grams : undefined,
      sku: formData.sku.trim() || null,
      vat_rate: [0, 9, 21].includes(formData.vat_rate) ? formData.vat_rate : undefined,
      tag_ids: selectedTagIds,
    };
    const { status, data, errorBody } = await patchProduct(productId, payload);
    if (status === 200 && data) {
      setProduct(data);
      onSave();
    } else {
      setApiError(errorBody?.detail ?? (data && typeof data === "object" && "detail" in data ? String((data as { detail: unknown }).detail) : "Update failed"));
    }
    setIsSaving(false);
  };

  const handleArchive = async () => {
    if (!productId) return;
    setApiError(null);
    const { status, data } = await archiveProduct(productId);
    if (status === 200 && data) {
      setProduct(data);
      onSave();
    } else {
      setApiError("Archive failed");
    }
  };

  const handleUnarchive = async () => {
    if (!productId) return;
    setApiError(null);
    const { status, data } = await unarchiveProduct(productId);
    if (status === 200 && data) {
      setProduct(data);
      onSave();
    } else {
      setApiError("Unarchive failed");
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!productId || !files?.length) return;
    setImageUploading(true);
    setApiError(null);
    const { status, data, errorDetail } = await uploadProductImages(productId, Array.from(files));
    if (status === 201 && data && product) {
      setProduct({ ...product, images: data.images, primary_image_url: data.primary_image_url });
      onSave();
    } else {
      setApiError(errorDetail || "Upload failed");
    }
    setImageUploading(false);
    e.target.value = "";
  };

  const handleSetPrimary = async (imageId: number) => {
    if (!productId) return;
    setApiError(null);
    const { status, data } = await patchProductImage(productId, imageId, { is_primary: true });
    if (status === 200 && data && product) {
      const images = product.images.map((img) =>
        img.id === imageId ? { ...img, is_primary: true } : { ...img, is_primary: false }
      );
      setProduct({ ...product, images, primary_image_url: data.url });
      onSave();
    } else {
      setApiError("Set primary failed");
    }
  };

  const handleMoveImage = async (image: ProductDetailImage, direction: "up" | "down") => {
    if (!productId || !product?.images?.length) return;
    const idx = product.images.findIndex((i) => i.id === image.id);
    if (idx < 0) return;
    const newOrder = direction === "up" ? (idx === 0 ? 0 : image.sort_order - 1) : image.sort_order + 1;
    setApiError(null);
    const { status, data } = await patchProductImage(productId, image.id, { sort_order: newOrder });
    if (status === 200 && data) {
      await loadProduct(productId);
      onSave();
    } else {
      setApiError("Reorder failed");
    }
  };

  const handleDeleteImage = async (imageId: number) => {
    if (!productId) return;
    setApiError(null);
    const { status } = await deleteProductImage(productId, imageId);
    if (status === 200 && product) {
      setProduct({
        ...product,
        images: product.images.filter((i) => i.id !== imageId),
        primary_image_url: product.images.find((i) => i.id !== imageId && i.is_primary)?.url ?? product.images.find((i) => i.id !== imageId)?.url ?? "",
      });
      onSave();
    } else {
      setApiError("Delete image failed");
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 bg-black/50 z-40" onClick={onClose} aria-hidden />
      <div className="fixed right-0 top-0 h-full w-full max-w-2xl bg-white shadow-xl z-50 overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">
            {createMode ? "New Product" : product ? product.name : "Product"}
          </h2>
          <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-gray-100 text-gray-600">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {apiError && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-2 text-sm text-red-700" role="alert">
              ⚠ {apiError}
            </div>
          )}

          {createMode ? (
            <Card>
              <CardHeader><CardTitle>Details</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <label className="block text-xs text-gray-600 mb-1">Name *</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData((f) => ({ ...f, name: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg"
                    placeholder="Product name"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-600 mb-1">Slug</label>
                  <input
                    type="text"
                    value={formData.slug}
                    onChange={(e) => setFormData((f) => ({ ...f, slug: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg"
                    placeholder="url-slug (auto from name if empty)"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-600 mb-1">Price (€)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={(formData.price_cents / 100).toFixed(2)}
                    onChange={(e) => setFormData((f) => ({ ...f, price_cents: Math.round((parseFloat(e.target.value) || 0) * 100) }))}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-600 mb-1">Weight (g)</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.weight_grams}
                    onChange={(e) => setFormData((f) => ({ ...f, weight_grams: parseInt(e.target.value, 10) || 0 }))}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-600 mb-1">VAT rate</label>
                  <select
                    value={formData.vat_rate}
                    onChange={(e) => setFormData((f) => ({ ...f, vat_rate: parseInt(e.target.value, 10) }))}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg"
                  >
                    <option value={21}>21%</option>
                    <option value={9}>9%</option>
                    <option value={0}>0%</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-gray-600 mb-1">SKU</label>
                  <input
                    type="text"
                    value={formData.sku}
                    onChange={(e) => setFormData((f) => ({ ...f, sku: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg"
                    placeholder="Optional"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-600 mb-1">Initial stock quantity</label>
                  <input
                    type="number"
                    min={0}
                    value={formData.initial_stock_quantity || ""}
                    onChange={(e) => setFormData((f) => ({ ...f, initial_stock_quantity: parseInt(e.target.value, 10) || 0 }))}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg"
                    placeholder="0 (skip)"
                  />
                  <p className="text-[11px] text-gray-400 mt-0.5">Leave empty or 0 to skip — you can add stock later from Inventory.</p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="create-active"
                    checked={formData.is_active}
                    onChange={(e) => setFormData((f) => ({ ...f, is_active: e.target.checked }))}
                    className="rounded"
                  />
                  <label htmlFor="create-active" className="text-sm">In stock</label>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="create-published"
                    checked={formData.is_published}
                    onChange={(e) => setFormData((f) => ({ ...f, is_published: e.target.checked }))}
                    className="rounded"
                  />
                  <label htmlFor="create-published" className="text-sm">Published</label>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="create-limited"
                    checked={formData.is_limited_drop}
                    onChange={(e) => setFormData((f) => ({ ...f, is_limited_drop: e.target.checked }))}
                    className="rounded"
                  />
                  <label htmlFor="create-limited" className="text-sm">Limited Drop</label>
                </div>
                <div>
                  <label className="block text-xs text-gray-600 mb-1">Upload image</label>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => setPendingFiles(e.target.files ? Array.from(e.target.files) : [])}
                    className="block w-full text-sm text-gray-500 file:mr-2 file:py-2 file:px-3 file:rounded file:border file:border-gray-300 file:bg-gray-100"
                  />
                  {pendingFiles.length > 0 && (
                    <p className="mt-1 text-xs text-gray-500">{pendingFiles.length} file(s) selected</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs text-gray-600 mb-1">Description</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData((f) => ({ ...f, description: e.target.value }))}
                    rows={4}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg"
                  />
                </div>
                <div className="flex gap-2 pt-2">
                  <Button variant="secondary" size="sm" onClick={clearPendingAndClose}>Cancel</Button>
                  <Button variant="primary" size="sm" onClick={handleCreate} disabled={isSaving}>
                    <Save className="h-4 w-4 mr-1" />
                    {uploadPhase === "creating" ? "Creating…" : uploadPhase === "uploading" ? "Uploading image…" : isSaving ? "Creating…" : "Create"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : isLoading ? (
            <div className="text-center text-gray-500 py-12">Loading…</div>
          ) : product ? (
            <>
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>Summary</CardTitle>
                    <StatusPill tone={product.is_archived ? "neutral" : product.is_active ? "success" : "neutral"}>
                      {product.is_archived ? "Archived" : product.is_active ? "In stock" : "Out of stock"}
                    </StatusPill>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Price</span>
                    <span className="font-medium">{formatCents(product.price_cents)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Weight</span>
                    <span className="font-medium">{product.weight_grams}g</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Slug</span>
                    <span className="text-sm font-mono">{product.slug}</span>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader><CardTitle>Edit</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">Name</label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData((f) => ({ ...f, name: e.target.value }))}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">Slug</label>
                    <input
                      type="text"
                      value={formData.slug}
                      onChange={(e) => setFormData((f) => ({ ...f, slug: e.target.value }))}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">Price (€)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={(formData.price_cents / 100).toFixed(2)}
                      onChange={(e) => setFormData((f) => ({ ...f, price_cents: Math.round((parseFloat(e.target.value) || 0) * 100) }))}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">Weight (g)</label>
                    <input
                      type="number"
                      min="0"
                      value={formData.weight_grams}
                      onChange={(e) => setFormData((f) => ({ ...f, weight_grams: parseInt(e.target.value, 10) || 0 }))}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">VAT rate</label>
                    <select
                      value={formData.vat_rate}
                      onChange={(e) => setFormData((f) => ({ ...f, vat_rate: parseInt(e.target.value, 10) }))}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg"
                    >
                      <option value={21}>21%</option>
                      <option value={9}>9%</option>
                      <option value={0}>0%</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">SKU</label>
                    <input
                      type="text"
                      value={formData.sku}
                      onChange={(e) => setFormData((f) => ({ ...f, sku: e.target.value }))}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="edit-active"
                      checked={formData.is_active}
                      onChange={(e) => setFormData((f) => ({ ...f, is_active: e.target.checked }))}
                      className="rounded"
                    />
                    <label htmlFor="edit-active" className="text-sm">In stock</label>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="edit-published"
                      checked={formData.is_published}
                      disabled={product.is_archived}
                      onChange={(e) => setFormData((f) => ({ ...f, is_published: e.target.checked }))}
                      className="rounded"
                    />
                    <label htmlFor="edit-published" className="text-sm">Published</label>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="edit-limited"
                      checked={formData.is_limited_drop}
                      onChange={(e) => setFormData((f) => ({ ...f, is_limited_drop: e.target.checked }))}
                      className="rounded"
                    />
                    <label htmlFor="edit-limited" className="text-sm">Limited Drop</label>
                  </div>
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">Description</label>
                    <textarea
                      value={formData.description}
                      onChange={(e) => setFormData((f) => ({ ...f, description: e.target.value }))}
                      rows={4}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg"
                    />
                  </div>
                  <div className="flex gap-2 pt-2">
                    <Button variant="primary" size="sm" onClick={handlePatch} disabled={isSaving}>
                      <Save className="h-4 w-4 mr-1" />
                      {isSaving ? "Saving…" : "Save"}
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Product tags */}
              {canViewTags && allTags.length > 0 && (
                <Card>
                  <CardHeader><CardTitle>Product Tags</CardTitle></CardHeader>
                  <CardContent>
                    <TagCheckboxGroup
                      allTags={allTags}
                      selectedTagIds={selectedTagIds}
                      onChange={setSelectedTagIds}
                      disabled={!canManageTags}
                    />
                    {canManageTags && (
                      <div className="flex gap-2 pt-3">
                        <Button variant="primary" size="sm" onClick={handlePatch} disabled={isSaving}>
                          <Save className="h-4 w-4 mr-1" />
                          {isSaving ? "Saving…" : "Save"}
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* Archive / Unarchive */}
              <Card>
                <CardHeader><CardTitle>Archive</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  {product.is_archived ? (
                    <Button variant="secondary" size="sm" onClick={handleUnarchive}>
                      <ArchiveRestore className="h-4 w-4 mr-1" />
                      Unarchive
                    </Button>
                  ) : (
                    <Button variant="secondary" size="sm" onClick={handleArchive}>
                      <Archive className="h-4 w-4 mr-1" />
                      Archive
                    </Button>
                  )}
                </CardContent>
              </Card>

              {/* Product gallery */}
              <Card>
                <CardHeader>
                  <CardTitle>Product gallery ({product.images?.length ?? 0})</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">Add images to product gallery</label>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleImageUpload}
                      disabled={imageUploading}
                      className="block w-full text-sm text-gray-500 file:mr-2 file:py-2 file:px-3 file:rounded file:border file:border-gray-300 file:bg-gray-100"
                    />
                    {imageUploading && <span className="text-xs text-gray-500">Uploading…</span>}
                  </div>
                  {product.images && product.images.length > 0 && (
                    <ul className="space-y-2">
                      {product.images
                        .slice()
                        .sort((a, b) => a.sort_order - b.sort_order)
                        .map((img, idx, arr) => (
                          <li key={img.id} className="flex items-center gap-2 border border-gray-200 rounded-lg p-2">
                            <Image
                              src={mediaUrl(img.url)}
                              alt={img.alt_text || product.name}
                              width={56}
                              height={56}
                              className="w-14 h-14 object-cover rounded"
                            />
                            <div className="flex-1 min-w-0">
                              <span className="text-xs text-gray-500">Order {img.sort_order}</span>
                              {img.is_primary && (
                                <span className="ml-2 text-xs text-indigo-600">Primary</span>
                              )}
                            </div>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleSetPrimary(img.id)}
                                disabled={img.is_primary}
                                className="p-1.5 rounded hover:bg-gray-100 disabled:opacity-50"
                                title="Set as primary"
                              >
                                <Star className={`h-4 w-4 ${img.is_primary ? "fill-amber-400 text-amber-500" : "text-gray-400"}`} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveImage(img, "up")}
                                disabled={idx === 0}
                                className="p-1.5 rounded hover:bg-gray-100 disabled:opacity-50"
                                title="Move up"
                              >
                                <ChevronUp className="h-4 w-4 text-gray-500" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveImage(img, "down")}
                                disabled={idx === arr.length - 1}
                                className="p-1.5 rounded hover:bg-gray-100 disabled:opacity-50"
                                title="Move down"
                              >
                                <ChevronDown className="h-4 w-4 text-gray-500" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteImage(img.id)}
                                className="p-1.5 rounded hover:bg-red-50 text-red-600"
                                title="Delete"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </li>
                        ))}
                    </ul>
                  )}
                </CardContent>
              </Card>
            </>
          ) : null}
        </div>
      </div>
    </>
  );
}

/* ---- Tag checkbox group (grouped by category) ---- */

function TagCheckboxGroup({
  allTags,
  selectedTagIds,
  onChange,
  disabled,
}: {
  allTags: ProductTagItem[];
  selectedTagIds: number[];
  onChange: (ids: number[]) => void;
  disabled: boolean;
}) {
  const grouped = TAG_CATEGORIES.map((cat) => ({
    category: cat,
    label: CATEGORY_LABELS[cat],
    tags: allTags.filter((t) => t.category === cat),
  })).filter((g) => g.tags.length > 0);

  const toggle = (id: number) => {
    if (disabled) return;
    onChange(
      selectedTagIds.includes(id)
        ? selectedTagIds.filter((tid) => tid !== id)
        : [...selectedTagIds, id],
    );
  };

  return (
    <div className="space-y-3">
      <label className="block text-xs text-gray-600 mb-1">Product tags</label>
      {grouped.map((group) => (
        <div key={group.category}>
          <div className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">
            {group.label}
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            {group.tags.map((tag) => (
              <label key={tag.id} className={`flex items-center gap-1.5 text-sm ${disabled ? "opacity-60" : "cursor-pointer"}`}>
                <input
                  type="checkbox"
                  checked={selectedTagIds.includes(tag.id)}
                  onChange={() => toggle(tag.id)}
                  disabled={disabled}
                  className="rounded"
                />
                {tag.name}
              </label>
            ))}
          </div>
        </div>
      ))}
      {disabled && (
        <p className="text-[11px] text-gray-400">You don&apos;t have permission to edit tags.</p>
      )}
    </div>
  );
}
