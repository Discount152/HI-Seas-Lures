"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronRight, Plus } from "lucide-react";
import PageHeader from "@/components/bo/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { DataTable, THead, TH, TBody, TR, TD } from "@/components/ui/Table";
import { Badge } from "@/components/ui/Badge";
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

  const [tags, setTags] = useState<ProductTagItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  // Create / edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTag, setEditingTag] = useState<ProductTagItem | null>(null);
  const [formName, setFormName] = useState("");
  const [formSlug, setFormSlug] = useState("");
  const [formCategory, setFormCategory] = useState<ProductTagCategory>("water_type");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<ProductTagItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const fetchTags = useCallback(async () => {
    setLoading(true);
    const { status, data } = await listTags();
    if (status === 200 && data) setTags(data.results);
    else setTags([]);
    setLoading(false);
  }, []);

  useEffect(() => {
    queueMicrotask(() => { if (canView) fetchTags(); });
  }, [canView, fetchTags]);

  const grouped = useMemo(() => {
    const map: Record<string, ProductTagItem[]> = {};
    for (const cat of CATEGORIES) map[cat] = [];
    for (const tag of tags) {
      if (map[tag.category]) map[tag.category].push(tag);
    }
    return map;
  }, [tags]);

  const totalCount = tags.length;
  const categoriesUsed = CATEGORIES.filter((c) => grouped[c].length > 0).length;

  const toggleCollapse = (cat: string) =>
    setCollapsed((prev) => ({ ...prev, [cat]: !prev[cat] }));

  /* ---- Create / Edit ---- */

  const openCreate = (category?: ProductTagCategory) => {
    setEditingTag(null);
    setFormName("");
    setFormSlug("");
    setFormCategory(category ?? "water_type");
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
        setTags((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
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
        setTags((prev) => [...prev, created]);
        closeModal();
      } else {
        setError(errorBody?.detail ?? "Create failed");
      }
    }
  };

  /* ---- Delete ---- */

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError(null);
    const { status, errorBody } = await deleteTag(deleteTarget.id);
    setDeleting(false);
    if (status === 204) {
      setTags((prev) => prev.filter((t) => t.id !== deleteTarget.id));
      setDeleteTarget(null);
    } else {
      setDeleteError(errorBody?.detail ?? "Delete failed");
    }
  };

  /* ---- Permission gate ---- */

  if (!canView) {
    return (
      <div className="space-y-6">
        <PageHeader title="Product Tags" />
        <Card>
          <CardContent>
            <div className="p-5 text-sm text-gray-600">
              You don&apos;t have permission to view product tags. Ask an admin to assign you the &quot;Can view product tags&quot; permission.
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  /* ---- Main render ---- */

  const subtitle = loading
    ? "Loading tags…"
    : totalCount === 0
      ? "No tags yet."
      : `${totalCount} tag${totalCount !== 1 ? "s" : ""} across ${categoriesUsed} categor${categoriesUsed !== 1 ? "ies" : "y"}`;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Product Tags"
        subtitle={subtitle}
        right={
          canManage ? (
            <Button variant="primary" onClick={() => openCreate()}>
              Add tag
            </Button>
          ) : undefined
        }
      />

      {loading && tags.length === 0 ? (
        <Card>
          <CardContent>
            <div className="p-8 text-center text-sm text-gray-500">Loading…</div>
          </CardContent>
        </Card>
      ) : (
        CATEGORIES.map((cat) => {
          const catTags = grouped[cat];
          const isCollapsed = !!collapsed[cat];
          return (
            <Card key={cat}>
              <CardHeader
                className={`flex cursor-pointer select-none items-center justify-between ${isCollapsed ? "pb-5" : "pb-0"}`}
                onClick={() => toggleCollapse(cat)}
              >
                <div className="flex items-center gap-2">
                  {isCollapsed ? (
                    <ChevronRight className="h-4 w-4 text-gray-400" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-gray-400" />
                  )}
                  <CardTitle>{CATEGORY_LABELS[cat]}</CardTitle>
                  <Badge tone="neutral">{catTags.length}</Badge>
                </div>
                {canManage && !isCollapsed && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openCreate(cat);
                    }}
                    className="flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-500"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add
                  </button>
                )}
              </CardHeader>

              {!isCollapsed && (
                <CardContent className="pt-3">
                  {catTags.length === 0 ? (
                    <p className="py-4 text-center text-sm text-gray-400">
                      No tags in this category.{" "}
                      {canManage && (
                        <button
                          type="button"
                          onClick={() => openCreate(cat)}
                          className="font-medium text-indigo-600 hover:text-indigo-500"
                        >
                          Add one
                        </button>
                      )}
                    </p>
                  ) : (
                    <DataTable>
                      <THead density="compact">
                        <TH density="compact">Name</TH>
                        <TH density="compact">Slug</TH>
                        <TH density="compact">Products</TH>
                        {canManage && <TH density="compact" align="right">Actions</TH>}
                      </THead>
                      <TBody>
                        {catTags.map((tag) => (
                          <TR key={tag.id} hoverable={false}>
                            <TD density="compact">{tag.name}</TD>
                            <TD density="compact" subtle>{tag.slug}</TD>
                            <TD density="compact">
                              {(tag.product_count ?? 0) === 0 ? (
                                <Badge tone="warn">0</Badge>
                              ) : (
                                <span className="text-sm text-gray-600">{tag.product_count}</span>
                              )}
                            </TD>
                            {canManage && (
                              <TD density="compact" align="right">
                                <div className="flex justify-end gap-2">
                                  <Button variant="secondary" size="sm" onClick={() => openEdit(tag)}>
                                    Edit
                                  </Button>
                                  <Button
                                    variant="secondary"
                                    size="sm"
                                    onClick={() => {
                                      setDeleteError(null);
                                      setDeleteTarget(tag);
                                    }}
                                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                  >
                                    Delete
                                  </Button>
                                </div>
                              </TD>
                            )}
                          </TR>
                        ))}
                      </TBody>
                    </DataTable>
                  )}
                </CardContent>
              )}
            </Card>
          );
        })
      )}

      {/* Create / Edit modal */}
      <Modal isOpen={modalOpen} onClose={closeModal} title={editingTag ? "Edit tag" : "Add tag"}>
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

      {/* Delete confirmation modal */}
      <Modal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Delete tag"
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            Delete <strong>{deleteTarget?.name}</strong>? This will not remove it from products that already use it.
          </p>
          {deleteError && (
            <div className="rounded bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-800">
              {deleteError}
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setDeleteTarget(null)} disabled={deleting}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={confirmDelete}
              disabled={deleting}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleting ? "Deleting…" : "Delete"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
