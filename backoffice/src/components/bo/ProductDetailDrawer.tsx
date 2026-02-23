"use client";

import { useEffect, useState } from "react";
import { X, Save } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import StatusPill from "@/components/ui/StatusPill";
import Image from "next/image";
import { getProductDetail, updateProduct, type ProductDetailResponse } from "@/lib/metrics";
import { djangoMediaUrl } from "@/lib/django";
import { useCurrency } from "@/contexts/CurrencyContext";

export function ProductDetailDrawer({
  productId,
  isOpen,
  onClose,
  onUpdate,
}: {
  productId: number | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdate?: () => void;
}) {
  const { formatCents } = useCurrency();
  const [product, setProduct] = useState<ProductDetailResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(false);
  
  // Edit form state
  const [editMode, setEditMode] = useState(false);
  const [formData, setFormData] = useState({
    price_cents: 0,
    weight_grams: 0,
    vat_rate: 21,
    description: "",
    is_active: false,
  });

  useEffect(() => {
    if (!isOpen || !productId) return;

    queueMicrotask(() => {
      setIsLoading(true);
      setError(false);
      setEditMode(false);
    });
    getProductDetail(productId)
      .then(({ status, data }) => {
        if (status === 200 && data) {
          setProduct(data);
          setFormData({
            price_cents: data.price_cents,
            weight_grams: data.weight_grams,
            vat_rate: data.vat_rate ?? 21,
            description: data.description || "",
            is_active: data.is_active,
          });
        } else {
          setError(true);
        }
      })
      .catch(() => setError(true))
      .finally(() => setIsLoading(false));
  }, [isOpen, productId]);

  const handleSave = async () => {
    if (!productId) return;
    
    setIsSaving(true);
    const { status, data } = await updateProduct(productId, formData);
    
    if (status === 200 && data) {
      setProduct(data);
      setEditMode(false);
      if (onUpdate) onUpdate();
    } else {
      alert("Failed to update product");
    }
    setIsSaving(false);
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Overlay */}
      <div className="fixed inset-0 bg-black/50 z-40" onClick={onClose} aria-hidden />
      
      {/* Drawer */}
      <div className="fixed right-0 top-0 h-full w-full max-w-2xl bg-white shadow-xl z-50 overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">
            {product ? product.name : "Product Details"}
          </h2>
          <div className="flex items-center gap-2">
            {editMode && (
              <Button
                variant="primary"
                size="sm"
                onClick={handleSave}
                disabled={isSaving}
              >
                <Save className="h-4 w-4 mr-1" />
                {isSaving ? "Saving..." : "Save"}
              </Button>
            )}
            <button onClick={onClose} className="p-2 rounded-lg hover:bg-gray-100 text-gray-600">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {isLoading ? (
            <div className="text-center text-gray-500 py-12">Loading…</div>
          ) : error ? (
            <div className="text-center text-red-600 py-12">Failed to load product</div>
          ) : product ? (
            <>
              {/* Summary */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>Summary</CardTitle>
                    {!editMode && (
                      <Button variant="secondary" size="sm" onClick={() => setEditMode(true)}>
                        Edit
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Status</span>
                    {editMode ? (
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={formData.is_active}
                          onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                          className="rounded"
                        />
                        <span className="text-sm">Active</span>
                      </label>
                    ) : (
                      <StatusPill tone={product.is_active ? "success" : "neutral"}>
                        {product.is_active ? "Active" : "Inactive"}
                      </StatusPill>
                    )}
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Price</span>
                    {editMode ? (
                      <div className="flex items-center gap-2">
                        <span className="text-sm">€</span>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={(formData.price_cents / 100).toFixed(2)}
                          onChange={(e) => {
                            const value = parseFloat(e.target.value) || 0;
                            setFormData({ ...formData, price_cents: Math.round(value * 100) });
                          }}
                          className="w-24 px-2 py-1 text-sm border border-gray-300 rounded"
                        />
                      </div>
                    ) : (
                      <span className="font-medium">{formatCents(product.price_cents)}</span>
                    )}
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Weight</span>
                    {editMode ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min="0"
                          value={formData.weight_grams}
                          onChange={(e) => {
                            const value = parseInt(e.target.value) || 0;
                            setFormData({ ...formData, weight_grams: value });
                          }}
                          className="w-24 px-2 py-1 text-sm border border-gray-300 rounded"
                        />
                        <span className="text-sm text-gray-500">grams</span>
                      </div>
                    ) : (
                      <span className="font-medium">{product.weight_grams}g</span>
                    )}
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">VAT rate</span>
                    {editMode ? (
                      <select
                        value={formData.vat_rate}
                        onChange={(e) => setFormData({ ...formData, vat_rate: parseInt(e.target.value, 10) })}
                        className="px-2 py-1 text-sm border border-gray-300 rounded"
                      >
                        <option value={21}>21%</option>
                        <option value={9}>9%</option>
                        <option value={0}>0%</option>
                      </select>
                    ) : (
                      <span className="font-medium">{(product as { vat_rate?: number }).vat_rate ?? 21}%</span>
                    )}
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Slug</span>
                    <span className="font-medium text-sm">{product.slug}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Created</span>
                    <span className="text-sm text-gray-500">
                      {new Date(product.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </CardContent>
              </Card>

              {/* Description */}
              <Card>
                <CardHeader>
                  <CardTitle>Description</CardTitle>
                </CardHeader>
                <CardContent>
                  {editMode ? (
                    <textarea
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      rows={6}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg"
                      placeholder="Product description..."
                    />
                  ) : (
                    <p className="text-sm text-gray-700 whitespace-pre-wrap">
                      {product.description || <span className="text-gray-400">No description</span>}
                    </p>
                  )}
                </CardContent>
              </Card>

              {/* Gallery Images (support both images[] with url and gallery_images[] with image_url) */}
              {(() => {
                const list = product.images?.length
                  ? product.images.map((img) => ({ id: img.id, url: img.url, alt_text: img.alt_text }))
                  : product.gallery_images?.map((img) => ({ id: img.id, url: img.image_url, alt_text: img.alt_text })) ?? [];
                if (list.length === 0) return null;
                return (
                  <Card>
                    <CardHeader>
                      <CardTitle>Gallery Images ({list.length})</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 gap-4">
                        {list.map((img) => (
                          <div key={img.id} className="relative aspect-square rounded-lg overflow-hidden border border-gray-200">
                            <Image
                              src={djangoMediaUrl(img.url)}
                              alt={img.alt_text || product.name}
                              fill
                              className="object-cover"
                              sizes="(max-width: 768px) 50vw, 200px"
                            />
                          </div>
                        ))}
                      </div>
                      <p className="text-xs text-gray-500 mt-2">Gallery editing on main Products CRUD page</p>
                    </CardContent>
                  </Card>
                );
              })()}

              {editMode && (
                <div className="flex items-center justify-end gap-2 pt-4 border-t border-gray-200">
                  <Button variant="secondary" size="sm" onClick={() => {
                    setEditMode(false);
                    // Reset form data
                    setFormData({
                      price_cents: product.price_cents,
                      weight_grams: product.weight_grams,
                      vat_rate: (product as { vat_rate?: number }).vat_rate ?? 21,
                      description: product.description || "",
                      is_active: product.is_active,
                    });
                  }}>
                    Cancel
                  </Button>
                  <Button variant="primary" size="sm" onClick={handleSave} disabled={isSaving}>
                    <Save className="h-4 w-4 mr-1" />
                    {isSaving ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
              )}
            </>
          ) : null}
        </div>
      </div>
    </>
  );
}
