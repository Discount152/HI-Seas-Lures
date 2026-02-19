"use client";

import { useCallback, useEffect, useState } from "react";
import PageHeader from "@/components/bo/PageHeader";
import { Card, CardContent } from "@/components/ui/Card";
import { DataTable, THead, TH, TBody, TR, TD } from "@/components/ui/Table";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useMe } from "@/components/bo/me-context";
import {
  listTags,
  createTag,
  patchTag,
  deleteTag,
  CATEGORY_LABELS,
  type ProductTagItem,
  type ProductTagCategory,
} from "@/lib/tags";

const CATEGORIES: ProductTagCategory[] = [
  "water_type",
  "species",
  "depth_current",
  "color",
];

export default function ProductTagsPage() {
  const me = useMe();
  const canView = me.permissions?.includes("bo.view_product_tags") ?? false;
  const canManage = me.permissions?.includes("bo.manage_product_tags") ?? false;

  const [data, setData] = useState<{ results: ProductTagItem[]; count: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<ProductTagCategory | "">("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTag, setEditingTag] = useState<ProductTagItem | null>(null);
  const [formName, setFormName] = useState("");
  const [formSlug, setFormSlug] = useState("");
  const [formCategory, setFormCategory] = useState<ProductTagCategory>("water_type");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const fetchTags = useCallback(async () => {
    setLoading(true);
    const { status, data: res } = await listTags(
      categoryFilter ? { category: categoryFilter as ProductTagCategory } : undefined
    );
    if (status === 200 && res) setData(res);
    else setData({ results: [], count: 0 });
    setLoading(false);
  }, [categoryFilter]);

  useEffect(() => {
    if (canView) fetchTags();
  }, [canView, fetchTags]);

  const openCreate = () => {
    setEditingTag(null);
    setFormName("");
    setFormSlug("");
    setFormCategory("water_type");
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (tag: ProductTagItem) => {
    setEditingTag(tag);
    setFormName(tag.name);
    setFormSlug(tag.slug);
    setFormCategory(tag.category);
    setError(null);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingTag(null);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    if (editingTag) {
      const { status, data: updated, errorBody } = await patchTag(editingTag.id, {
        name: formName.trim(),
        slug: formSlug.trim() || undefined,
        category: formCategory,
      });
      setSaving(false);
      if (status === 200 && updated) {
        setData((prev) =>
          prev
            ? {
                ...prev,
                results: prev.results.map((t) => (t.id === updated.id ? updated : t)),
                count: prev.count,
              }
            : null
        );
        closeModal();
      } else {
        setError(errorBody?.detail ?? "Update failed");
      }
    } else {
      const { status, data: created, errorBody } = await createTag({
        name: formName.trim(),
        category: formCategory,
        slug: formSlug.trim() || undefined,
      });
      setSaving(false);
      if (status === 201 && created) {
        setData((prev) =>
          prev
            ? { results: [created, ...prev.results], count: prev.count + 1 }
            : { results: [created], count: 1 }
        );
        closeModal();
      } else {
        setError(errorBody?.detail ?? "Create failed");
      }
    }
  };

  const handleDelete = async (tag: ProductTagItem) => {
    if (!confirm(`Delete tag "${tag.name}"? This will not remove it from products that already use it.`)) return;
    setDeletingId(tag.id);
    const { status, errorBody } = await deleteTag(tag.id);
    setDeletingId(null);
    if (status === 204) {
      setData((prev) =>
        prev
          ? {
              results: prev.results.filter((t) => t.id !== tag.id),
              count: prev.count - 1,
            }
          : null
      );
    } else {
      alert(errorBody?.detail ?? "Delete failed");
    }
  };

  if (!canView) {
    return (
      <div className="space-y-6">
        <PageHeader title="Product Tags" />
        <Card>
          <CardContent>
            <div className="p-5 text-sm text-gray-600">
              You don’t have permission to view product tags. Ask an admin to assign you the “Can view product tags” permission.
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Product Tags"
        subtitle="Tags power the shop sidebar filters (water type, species, environment). Only water type, species, and depth/current appear on the storefront."
        right={
          canManage ? (
            <Button variant="primary" onClick={openCreate}>
              Add tag
            </Button>
          ) : undefined
        }
      />

      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-4 mb-4">
            <label className="text-sm font-medium text-gray-700">Category</label>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as ProductTagCategory | "")}
              className="rounded border border-gray-300 px-3 py-1.5 text-sm text-gray-900"
            >
              <option value="">All</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {CATEGORY_LABELS[c]}
                </option>
              ))}
            </select>
          </div>

          {loading && !data ? (
            <div className="p-8 text-center text-sm text-gray-500">Loading...</div>
          ) : data && data.results.length === 0 ? (
            <div className="p-8 text-center text-sm text-gray-500">
              No tags yet. {canManage ? "Add one to get started." : ""}
            </div>
          ) : data ? (
            <DataTable>
              <THead density="compact">
                <TH density="compact">Name</TH>
                <TH density="compact">Slug</TH>
                <TH density="compact">Category</TH>
                {canManage && <TH density="compact" align="right">Actions</TH>}
              </THead>
              <TBody>
                {data.results.map((tag) => (
                  <TR key={tag.id} hoverable={false}>
                    <TD density="compact">{tag.name}</TD>
                    <TD density="compact">{tag.slug}</TD>
                    <TD density="compact">{CATEGORY_LABELS[tag.category]}</TD>
                    {canManage && (
                      <TD density="compact" align="right">
                        <div className="flex justify-end gap-2">
                          <Button variant="secondary" size="sm" onClick={() => openEdit(tag)}>
                            Edit
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => handleDelete(tag)}
                            disabled={deletingId === tag.id}
                          >
                            {deletingId === tag.id ? "…" : "Delete"}
                          </Button>
                        </div>
                      </TD>
                    )}
                  </TR>
                ))}
              </TBody>
            </DataTable>
          ) : null}
        </CardContent>
      </Card>

      <Modal open={modalOpen} onClose={closeModal} title={editingTag ? "Edit tag" : "Add tag"}>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-800">
              {error}
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
            <input
              type="text"
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              required
              maxLength={50}
              className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900"
              placeholder="e.g. Freshwater"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Slug (optional)</label>
            <input
              type="text"
              value={formSlug}
              onChange={(e) => setFormSlug(e.target.value)}
              maxLength={50}
              className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900"
              placeholder="Leave empty to generate from name"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
            <select
              value={formCategory}
              onChange={(e) => setFormCategory(e.target.value as ProductTagCategory)}
              className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {CATEGORY_LABELS[c]}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={closeModal}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? "Saving…" : editingTag ? "Save" : "Create"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
