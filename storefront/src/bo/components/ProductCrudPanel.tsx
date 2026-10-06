"use client";

import { useCallback, useEffect, useState } from "react";
import { X, Save, Archive, ArchiveRestore, Star, ChevronUp, ChevronDown, Trash2, Upload, Image as ImageIcon, Loader2 } from "lucide-react";
import { Button } from "@/bo/ui/Button";
import StatusPill from "@/bo/ui/StatusPill";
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
} from "@/bo/lib/products";
import Image from "next/image";
import { listTags, CATEGORY_LABELS, type ProductTagItem, type ProductTagCategory } from "@/bo/lib/tags";
import { usePermissions } from "@/bo/hooks/usePermissions";
import { mediaUrl } from "@/bo/lib/urls";
import { useCurrency } from "@/bo/contexts/CurrencyContext";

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

  const statusTone = product?.is_archived ? "neutral" : product?.is_active ? "success" : "danger";
  const statusLabel = product?.is_archived ? "Archived" : product?.is_active ? "Active" : "Out of stock";

  if (!isOpen) return null;

  return (
    <>
      <div className="drawer-overlay open" onClick={onClose} aria-hidden />
      <aside className="drawer open" role="dialog" aria-modal="true" aria-label={createMode ? "New product" : "Product detail"}>
        <div className="drawer-head">
          <div>
            <h2>{createMode ? "New product" : product ? product.name : "Product"}</h2>
            <div className="sub">
              {createMode ? "Create a new catalog item" : "Editing product · changes save on Save"}
            </div>
          </div>
          <button type="button" onClick={onClose} className="icon-btn" aria-label="Close">
            <X strokeWidth={2} />
          </button>
        </div>

        <div className="drawer-body">
          {apiError && <p className="msg-err" role="alert">{apiError}</p>}

          {createMode ? (
            <>
              <div className="dsection">
                <div className="dsection-head">
                  <h3>Details</h3>
                  <StatusPill tone={formData.is_active ? "teal" : "neutral"}>
                    {formData.is_active ? "Active" : "Inactive"}
                  </StatusPill>
                </div>
                <div className="dfield">
                  <label>Product name *</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData((f) => ({ ...f, name: e.target.value }))}
                    placeholder="Product name"
                  />
                </div>
                <div className="fg2">
                  <div className="dfield">
                    <label>Price</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={(formData.price_cents / 100).toFixed(2)}
                      onChange={(e) => setFormData((f) => ({ ...f, price_cents: Math.round((parseFloat(e.target.value) || 0) * 100) }))}
                    />
                  </div>
                  <div className="dfield">
                    <label>Weight (g)</label>
                    <input
                      type="number"
                      min="0"
                      value={formData.weight_grams}
                      onChange={(e) => setFormData((f) => ({ ...f, weight_grams: parseInt(e.target.value, 10) || 0 }))}
                    />
                  </div>
                  <div className="dfield">
                    <label>VAT rate</label>
                    <select
                      value={formData.vat_rate}
                      onChange={(e) => setFormData((f) => ({ ...f, vat_rate: parseInt(e.target.value, 10) }))}
                    >
                      <option value={21}>21%</option>
                      <option value={9}>9%</option>
                      <option value={0}>0%</option>
                    </select>
                  </div>
                  <div className="dfield">
                    <label>SKU</label>
                    <input
                      type="text"
                      value={formData.sku}
                      onChange={(e) => setFormData((f) => ({ ...f, sku: e.target.value }))}
                      placeholder="Optional"
                    />
                  </div>
                </div>
                <div className="dfield">
                  <label>Slug</label>
                  <input
                    type="text"
                    value={formData.slug}
                    onChange={(e) => setFormData((f) => ({ ...f, slug: e.target.value }))}
                    placeholder="url-slug (auto from name if empty)"
                  />
                </div>
                <div className="dfield">
                  <label>Initial stock quantity</label>
                  <input
                    type="number"
                    min={0}
                    value={formData.initial_stock_quantity || ""}
                    onChange={(e) => setFormData((f) => ({ ...f, initial_stock_quantity: parseInt(e.target.value, 10) || 0 }))}
                    placeholder="0 (skip)"
                  />
                  <p className="slot-note">Leave empty or 0 to skip — add stock later from Inventory.</p>
                </div>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={formData.is_active}
                    onChange={(e) => setFormData((f) => ({ ...f, is_active: e.target.checked }))}
                  />
                  In stock
                </label>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={formData.is_published}
                    onChange={(e) => setFormData((f) => ({ ...f, is_published: e.target.checked }))}
                  />
                  Published
                </label>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={formData.is_limited_drop}
                    onChange={(e) => setFormData((f) => ({ ...f, is_limited_drop: e.target.checked }))}
                  />
                  Limited drop
                </label>
              </div>

              <div className="dsection">
                <h3>Description</h3>
                <div className="dfield">
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData((f) => ({ ...f, description: e.target.value }))}
                    placeholder="Product description…"
                    rows={4}
                  />
                </div>
              </div>

              <div className="dsection">
                <div className="dsection-head">
                  <h3>Gallery</h3>
                </div>
                <div className="dfield">
                  <label className="btn btn-ghost btn-sm" style={{ cursor: "pointer", width: "fit-content" }}>
                    <Upload strokeWidth={1.9} />
                    {pendingFiles.length > 0 ? `${pendingFiles.length} file(s) selected` : "Choose images"}
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="sr-only"
                      onChange={(e) => setPendingFiles(e.target.files ? Array.from(e.target.files) : [])}
                    />
                  </label>
                </div>
                {pendingFiles.length > 0 && (
                  <div className="gallery">
                    {pendingFiles.slice(0, 4).map((file) => (
                      <div key={file.name} className="g">
                        <ImageIcon strokeWidth={1.5} aria-hidden />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {canViewTags && allTags.length > 0 && (
                <div className="dsection">
                  <h3>Product tags</h3>
                  <TagCheckboxGroup
                    allTags={allTags}
                    selectedTagIds={selectedTagIds}
                    onChange={setSelectedTagIds}
                    disabled={!canManageTags}
                  />
                </div>
              )}

              <div style={{ display: "flex", gap: 10 }}>
                <Button variant="ghost" style={{ flex: 1 }} onClick={clearPendingAndClose}>Cancel</Button>
                <Button variant="primary" style={{ flex: 1 }} onClick={handleCreate} disabled={isSaving}>
                  <Save strokeWidth={2} />
                  {uploadPhase === "creating" ? "Creating…" : uploadPhase === "uploading" ? "Uploading…" : isSaving ? "Creating…" : "Create product"}
                </Button>
              </div>
            </>
          ) : isLoading ? (
            <div style={{ padding: "48px 0", textAlign: "center", color: "var(--muted)", fontSize: 13 }}>
              <Loader2 className="animate-spin" style={{ height: 20, width: 20, margin: "0 auto 8px" }} />
              Loading…
            </div>
          ) : product ? (
            <>
              <div className="dsection">
                <div className="dsection-head">
                  <h3>Details</h3>
                  <StatusPill tone={statusTone === "success" ? "teal" : statusTone}>
                    {statusLabel}
                  </StatusPill>
                </div>
                <div className="dfield">
                  <label>Product name</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData((f) => ({ ...f, name: e.target.value }))}
                  />
                </div>
                <div className="fg2">
                  <div className="dfield">
                    <label>Price</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={(formData.price_cents / 100).toFixed(2)}
                      onChange={(e) => setFormData((f) => ({ ...f, price_cents: Math.round((parseFloat(e.target.value) || 0) * 100) }))}
                    />
                  </div>
                  <div className="dfield">
                    <label>Weight (g)</label>
                    <input
                      type="number"
                      min="0"
                      value={formData.weight_grams}
                      onChange={(e) => setFormData((f) => ({ ...f, weight_grams: parseInt(e.target.value, 10) || 0 }))}
                    />
                  </div>
                  <div className="dfield">
                    <label>VAT rate</label>
                    <select
                      value={formData.vat_rate}
                      onChange={(e) => setFormData((f) => ({ ...f, vat_rate: parseInt(e.target.value, 10) }))}
                    >
                      <option value={21}>21%</option>
                      <option value={9}>9%</option>
                      <option value={0}>0%</option>
                    </select>
                  </div>
                  <div className="dfield">
                    <label>SKU</label>
                    <input
                      type="text"
                      value={formData.sku}
                      onChange={(e) => setFormData((f) => ({ ...f, sku: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="dfield">
                  <label>Slug</label>
                  <input
                    type="text"
                    value={formData.slug}
                    onChange={(e) => setFormData((f) => ({ ...f, slug: e.target.value }))}
                  />
                </div>
                <div className="drow">
                  <span className="k">Listed price</span>
                  <span className="v">{formatCents(product.price_cents)}</span>
                </div>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={formData.is_active}
                    onChange={(e) => setFormData((f) => ({ ...f, is_active: e.target.checked }))}
                  />
                  In stock
                </label>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={formData.is_published}
                    disabled={product.is_archived}
                    onChange={(e) => setFormData((f) => ({ ...f, is_published: e.target.checked }))}
                  />
                  Published
                </label>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={formData.is_limited_drop}
                    onChange={(e) => setFormData((f) => ({ ...f, is_limited_drop: e.target.checked }))}
                  />
                  Limited drop
                </label>
              </div>

              <div className="dsection">
                <h3>Description</h3>
                <div className="dfield">
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData((f) => ({ ...f, description: e.target.value }))}
                    placeholder="Product description…"
                    rows={4}
                  />
                </div>
              </div>

              <div className="dsection">
                <div className="dsection-head">
                  <h3>Gallery</h3>
                  <label className="btn btn-ghost btn-sm" style={{ cursor: imageUploading ? "wait" : "pointer" }}>
                    <Upload strokeWidth={1.9} />
                    {imageUploading ? "Uploading…" : "Upload"}
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="sr-only"
                      disabled={imageUploading}
                      onChange={handleImageUpload}
                    />
                  </label>
                </div>
                {product.images && product.images.length > 0 ? (
                  <>
                    <div className="gallery">
                      {product.images
                        .slice()
                        .sort((a, b) => a.sort_order - b.sort_order)
                        .map((img) => (
                          <div key={img.id} className="g" style={{ overflow: "hidden", position: "relative" }}>
                            <Image
                              src={mediaUrl(img.url)}
                              alt={img.alt_text || product.name}
                              width={120}
                              height={120}
                              style={{ width: "100%", height: "100%", objectFit: "cover" }}
                            />
                            {img.is_primary && (
                              <span className="pill teal" style={{ position: "absolute", top: 6, left: 6, fontSize: 10 }}>
                                Primary
                              </span>
                            )}
                          </div>
                        ))}
                    </div>
                    <ul style={{ listStyle: "none", marginTop: 12 }}>
                      {product.images
                        .slice()
                        .sort((a, b) => a.sort_order - b.sort_order)
                        .map((img, idx, arr) => (
                          <li key={img.id} className="ohrow" style={{ marginBottom: 8 }}>
                            <div style={{ minWidth: 0 }}>
                              <div className="oh-id">Image #{img.id}</div>
                              <div className="oh-meta">Order {img.sort_order}{img.is_primary ? " · Primary" : ""}</div>
                            </div>
                            <div className="rowicon-btn">
                              <button
                                type="button"
                                className="iconlink"
                                onClick={() => handleSetPrimary(img.id)}
                                disabled={img.is_primary}
                                title="Set as primary"
                              >
                                <Star strokeWidth={1.9} style={img.is_primary ? { color: "var(--warn)" } : undefined} />
                              </button>
                              <button
                                type="button"
                                className="iconlink"
                                onClick={() => handleMoveImage(img, "up")}
                                disabled={idx === 0}
                                title="Move up"
                              >
                                <ChevronUp strokeWidth={1.9} />
                              </button>
                              <button
                                type="button"
                                className="iconlink"
                                onClick={() => handleMoveImage(img, "down")}
                                disabled={idx === arr.length - 1}
                                title="Move down"
                              >
                                <ChevronDown strokeWidth={1.9} />
                              </button>
                              <button
                                type="button"
                                className="iconlink danger"
                                onClick={() => handleDeleteImage(img.id)}
                                title="Delete"
                              >
                                <Trash2 strokeWidth={1.9} />
                              </button>
                            </div>
                          </li>
                        ))}
                    </ul>
                  </>
                ) : (
                  <div className="gallery">
                    <div className="g"><ImageIcon strokeWidth={1.5} aria-hidden /></div>
                    <div className="g"><ImageIcon strokeWidth={1.5} aria-hidden /></div>
                  </div>
                )}
              </div>

              {canViewTags && allTags.length > 0 && (
                <div className="dsection">
                  <h3>Product tags</h3>
                  <TagCheckboxGroup
                    allTags={allTags}
                    selectedTagIds={selectedTagIds}
                    onChange={setSelectedTagIds}
                    disabled={!canManageTags}
                  />
                </div>
              )}

              <div className="dsection">
                <h3>Archive</h3>
                {product.is_archived ? (
                  <Button variant="ghost" size="sm" onClick={handleUnarchive}>
                    <ArchiveRestore strokeWidth={1.9} />
                    Unarchive
                  </Button>
                ) : (
                  <Button variant="ghost" size="sm" onClick={handleArchive}>
                    <Archive strokeWidth={1.9} />
                    Archive
                  </Button>
                )}
              </div>

              <div style={{ display: "flex", gap: 10 }}>
                <Button variant="ghost" style={{ flex: 1 }} onClick={onClose}>Cancel</Button>
                <Button variant="primary" style={{ flex: 1 }} onClick={handlePatch} disabled={isSaving}>
                  <Save strokeWidth={2} />
                  {isSaving ? "Saving…" : "Save changes"}
                </Button>
              </div>
            </>
          ) : null}
        </div>
      </aside>
    </>
  );
}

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
    <div>
      {grouped.map((group) => (
        <div key={group.category} style={{ marginBottom: 12 }}>
          <div className="slot-label">{group.label}</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px 16px" }}>
            {group.tags.map((tag) => (
              <label key={tag.id} className="check" style={disabled ? { opacity: 0.6 } : undefined}>
                <input
                  type="checkbox"
                  checked={selectedTagIds.includes(tag.id)}
                  onChange={() => toggle(tag.id)}
                  disabled={disabled}
                />
                {tag.name}
              </label>
            ))}
          </div>
        </div>
      ))}
      {disabled && (
        <p className="slot-note">You don&apos;t have permission to edit tags.</p>
      )}
    </div>
  );
}
