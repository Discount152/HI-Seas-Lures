"use client";



import { useCallback, useEffect, useMemo, useState } from "react";

import Link from "next/link";

import { ChevronDown, ChevronLeft, ChevronRight, Plus } from "lucide-react";

import PageHeader from "@/bo/components/PageHeader";

import { Card, CardHeader, CardTitle } from "@/bo/ui/Card";

import { DataTable, THead, TH, TBody, TR, TD } from "@/bo/ui/Table";

import { Badge } from "@/bo/ui/Badge";

import { Button } from "@/bo/ui/Button";

import { Modal } from "@/bo/ui/Modal";

import { cn } from "@/bo/lib/cn";

import { useMe } from "@/bo/components/me-context";

import {

  listTags,

  createTag,

  patchTag,

  deleteTag,

  CATEGORY_LABELS,

  type ProductTagItem,

  type ProductTagCategory,

} from "@/bo/lib/tags";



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



  const [modalOpen, setModalOpen] = useState(false);

  const [editingTag, setEditingTag] = useState<ProductTagItem | null>(null);

  const [formName, setFormName] = useState("");

  const [formSlug, setFormSlug] = useState("");

  const [formCategory, setFormCategory] = useState<ProductTagCategory>("water_type");

  const [saving, setSaving] = useState(false);

  const [error, setError] = useState<string | null>(null);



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



  if (!canView) {

    return (

      <div>

        <PageHeader title="Product Tags" />

        <Card>

          <p className="sec-note" style={{ padding: "8px 0" }}>

            You don&apos;t have permission to view product tags. Ask an admin to assign you the &quot;Can view product tags&quot; permission.

          </p>

        </Card>

      </div>

    );

  }



  const subtitle = loading

    ? "Loading tags…"

    : totalCount === 0

      ? "No tags yet."

      : `${totalCount} tag${totalCount !== 1 ? "s" : ""} across ${categoriesUsed} categor${categoriesUsed !== 1 ? "ies" : "y"}`;



  return (

    <div>

      <PageHeader

        title="Product Tags"

        subtitle={subtitle}

        right={

          canManage ? (

            <Button variant="primary" onClick={() => openCreate()}>

              <Plus strokeWidth={2} />

              Add tag

            </Button>

          ) : undefined

        }

      />



      {loading && tags.length === 0 ? (

        <p className="sec-note" style={{ padding: "32px 0", textAlign: "center" }}>Loading…</p>

      ) : (

        CATEGORIES.map((cat) => {

          const catTags = grouped[cat];

          const isCollapsed = !!collapsed[cat];

          return (

            <Card key={cat} style={{ marginBottom: 16 }}>

              <CardHeader

                className="acc-head"

                style={{ cursor: "pointer", marginBottom: isCollapsed ? 0 : 14 }}

                onClick={() => toggleCollapse(cat)}

              >

                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>

                  {isCollapsed ? (

                    <ChevronRight className="acc-chev" strokeWidth={1.9} />

                  ) : (

                    <ChevronDown className={cn("acc-chev", "open")} strokeWidth={1.9} />

                  )}

                  <CardTitle>{CATEGORY_LABELS[cat]}</CardTitle>

                  <Badge tone="neutral" dot={false}>{catTags.length}</Badge>

                </div>

                {canManage && !isCollapsed && (

                  <button

                    type="button"

                    onClick={(e) => {

                      e.stopPropagation();

                      openCreate(cat);

                    }}

                    className="view-link"

                  >

                    <Plus strokeWidth={1.9} />

                    Add

                  </button>

                )}

              </CardHeader>



              {!isCollapsed && (

                <>

                  {catTags.length === 0 ? (

                    <p className="sec-note" style={{ padding: "12px 0", textAlign: "center" }}>

                      No tags in this category.{" "}

                      {canManage && (

                        <button type="button" onClick={() => openCreate(cat)} className="view-link">

                          Add one

                        </button>

                      )}

                    </p>

                  ) : (

                    <DataTable>

                      <THead>

                        <TH>Name</TH>

                        <TH>Slug</TH>

                        <TH>Products</TH>

                        {canManage && <TH align="right">Actions</TH>}

                      </THead>

                      <TBody>

                        {catTags.map((tag) => (

                          <TR key={tag.id} hoverable={false}>

                            <TD className="cell-strong">{tag.name}</TD>

                            <TD subtle className="cell-mono">{tag.slug}</TD>

                            <TD>

                              {(tag.product_count ?? 0) === 0 ? (

                                <Badge tone="warn" dot={false}>0</Badge>

                              ) : (

                                <span className="cell-sub">{tag.product_count}</span>

                              )}

                            </TD>

                            {canManage && (

                              <TD align="right">

                                <Button variant="ghost" size="sm" onClick={() => openEdit(tag)}>

                                  Edit

                                </Button>{" "}

                                <button

                                  type="button"

                                  className="rowdel"

                                  onClick={() => {

                                    setDeleteError(null);

                                    setDeleteTarget(tag);

                                  }}

                                >

                                  Delete

                                </button>

                              </TD>

                            )}

                          </TR>

                        ))}

                      </TBody>

                    </DataTable>

                  )}

                </>

              )}

            </Card>

          );

        })

      )}



      <Modal

        isOpen={modalOpen}

        onClose={closeModal}

        title={editingTag ? "Edit tag" : "Add tag"}

        footer={

          <>

            <Button type="button" variant="secondary" onClick={closeModal}>

              Cancel

            </Button>

            <Button type="submit" form="tag-form" variant="primary" disabled={saving}>

              {saving ? "Saving…" : editingTag ? "Save" : "Create"}

            </Button>

          </>

        }

      >

        <form id="tag-form" onSubmit={handleSubmit}>

          {error && <p className="msg-err" style={{ marginBottom: 12 }}>{error}</p>}

          <div className="dfield">

            <label>Name</label>

            <input

              type="text"

              value={formName}

              onChange={(e) => setFormName(e.target.value)}

              required

              maxLength={50}

              placeholder="e.g. Freshwater"

            />

          </div>

          <div className="dfield">

            <label>Slug (optional)</label>

            <input

              type="text"

              value={formSlug}

              onChange={(e) => setFormSlug(e.target.value)}

              maxLength={50}

              placeholder="Leave empty to generate from name"

            />

          </div>

          <div className="dfield">

            <label>Category</label>

            <select

              value={formCategory}

              onChange={(e) => setFormCategory(e.target.value as ProductTagCategory)}

            >

              {CATEGORIES.map((c) => (

                <option key={c} value={c}>

                  {CATEGORY_LABELS[c]}

                </option>

              ))}

            </select>

          </div>

        </form>

      </Modal>



      <Modal

        isOpen={!!deleteTarget}

        onClose={() => setDeleteTarget(null)}

        title="Delete tag"

        footer={

          <>

            <Button variant="secondary" onClick={() => setDeleteTarget(null)} disabled={deleting}>

              Cancel

            </Button>

            <Button variant="ghost" onClick={confirmDelete} disabled={deleting} style={{ color: "var(--danger)" }}>

              {deleting ? "Deleting…" : "Delete"}

            </Button>

          </>

        }

      >

        <p style={{ fontSize: 13, color: "var(--text-body)", lineHeight: 1.55 }}>

          Delete <strong>{deleteTarget?.name}</strong>? This will not remove it from products that already use it.

        </p>

        {deleteError && <p className="msg-err" style={{ marginTop: 12 }}>{deleteError}</p>}

      </Modal>



      <Link href="/bo/settings" className="backlink">

        <ChevronLeft strokeWidth={2} style={{ height: 15, width: 15 }} />

        Back to Settings

      </Link>

    </div>

  );

}

