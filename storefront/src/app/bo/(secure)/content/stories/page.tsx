"use client";

import { useCallback, useEffect, useState } from "react";
import {
  getStoriesBlocks,
  createStoriesBlockText,
  createStoriesBlockVideo,
  createStoriesBlockImage,
  updateStoriesBlock,
  deleteStoriesBlock,
  type StoriesBlock,
} from "@/bo/lib/stories-blocks";
import { getSiteImagesList, uploadSiteImage, deleteSiteImage } from "@/bo/lib/site-images";
import { storefrontBaseUrl } from "@/bo/lib/urls";
import { Upload, Trash2, Loader2, Type, Video, Pencil, Image as ImageIcon } from "lucide-react";

const STORIES_HERO_SLOT = "stories_hero";

export default function StoriesTabPage() {
  const [blocks, setBlocks] = useState<StoriesBlock[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState<"text" | "video" | "image" | null>(null);
  const [deleting, setDeleting] = useState<number | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editContent, setEditContent] = useState("");
  const [heroUrl, setHeroUrl] = useState<string | null>(null);
  const [heroLoading, setHeroLoading] = useState(true);
  const [heroUploading, setHeroUploading] = useState(false);
  const [heroDeleting, setHeroDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { status, data } = await getStoriesBlocks();
    if (status === 200 && data?.blocks) setBlocks(data.blocks);
    else setError("Failed to load stories blocks.");
    setLoading(false);
  }, []);

  const loadHero = useCallback(async () => {
    setHeroLoading(true);
    const { status, data } = await getSiteImagesList();
    if (status === 200 && data?.slots) {
      const slot = data.slots.find((s) => s.key === STORIES_HERO_SLOT);
      setHeroUrl(slot?.url ?? null);
    }
    setHeroLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    loadHero();
  }, [loadHero]);

  async function handleAddText() {
    const content = window.prompt("Enter paragraph text:");
    if (content == null) return;
    setAdding("text");
    setError(null);
    const { status, data } = await createStoriesBlockText(content.trim());
    setAdding(null);
    if (status === 201 && data && "id" in data) {
      setBlocks((prev) => [...prev, data as StoriesBlock]);
    } else {
      setError((data && "detail" in data && data.detail) || "Failed to add text block.");
    }
  }

  async function handleAddVideo() {
    const url = window.prompt("Enter video URL (YouTube or Vimeo embed URL):");
    if (url == null) return;
    setAdding("video");
    setError(null);
    const { status, data } = await createStoriesBlockVideo(url.trim());
    setAdding(null);
    if (status === 201 && data && "id" in data) {
      setBlocks((prev) => [...prev, data as StoriesBlock]);
    } else {
      setError((data && "detail" in data && data.detail) || "Failed to add video block.");
    }
  }

  async function handleAddImage(file: File) {
    setAdding("image");
    setError(null);
    const { status, data } = await createStoriesBlockImage(file);
    setAdding(null);
    if (status === 201 && data && "id" in data) {
      setBlocks((prev) => [...prev, data as StoriesBlock]);
    } else {
      setError((data && "detail" in data && data.detail) || "Failed to upload image.");
    }
  }

  async function handleHeroUpload(file: File) {
    setHeroUploading(true);
    setError(null);
    const { status, data } = await uploadSiteImage(STORIES_HERO_SLOT, file);
    if (status === 201 && data && "url" in data) setHeroUrl(data.url);
    else setError((data && "detail" in data && data.detail) || "Upload failed.");
    setHeroUploading(false);
  }

  async function handleHeroRemove() {
    setHeroDeleting(true);
    setError(null);
    const { status } = await deleteSiteImage(STORIES_HERO_SLOT);
    if (status === 200) setHeroUrl(null);
    else setError("Failed to remove image.");
    setHeroDeleting(false);
  }

  function startEdit(block: StoriesBlock) {
    setEditingId(block.id);
    setEditContent(block.content ?? "");
  }

  async function saveEdit() {
    if (editingId == null) return;
    setError(null);
    const { status, data } = await updateStoriesBlock(editingId, { content: editContent });
    setEditingId(null);
    if (status === 200 && data && "id" in data) {
      setBlocks((prev) => prev.map((b) => (b.id === editingId ? (data as StoriesBlock) : b)));
    } else {
      setError((data && "detail" in data && data.detail) || "Failed to update.");
    }
  }

  async function handleDelete(id: number) {
    setDeleting(id);
    setError(null);
    const { status } = await deleteStoriesBlock(id);
    setDeleting(null);
    if (status === 200) setBlocks((prev) => prev.filter((b) => b.id !== id));
    else setError("Failed to delete block.");
  }

  const storefrontUrl = storefrontBaseUrl();

  return (
    <div>
      {error && (
        <p className="msg-err" style={{ marginBottom: 16 }}>
          {error}
        </p>
      )}

      <section className="card" style={{ marginBottom: 16 }}>
        <div className="card-head">
          <div>
            <div className="card-title">Stories hero image</div>
            <div className="card-sub">Banner at the top of the Stories page</div>
          </div>
          <a
            href={`${storefrontUrl}/stories`}
            target="_blank"
            rel="noopener noreferrer"
            className="view-link"
          >
            View on site →
          </a>
        </div>
        {heroLoading ? (
          <div className="sec-note" style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Loader2 className="animate-spin" style={{ height: 14, width: 14 }} />
            Loading…
          </div>
        ) : (
          <div className="imgslot">
            <div className="imgbox">
              {heroUrl ? (
                <img src={heroUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
              ) : (
                <ImageIcon aria-hidden />
              )}
            </div>
            <div className="imgctl">
              <div className="row">
                <label className="btn btn-ghost btn-sm" style={{ cursor: "pointer" }}>
                  <Upload strokeWidth={1.9} />
                  {heroUploading ? "Uploading…" : "Upload"}
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    disabled={heroUploading || heroDeleting}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleHeroUpload(f);
                      e.target.value = "";
                    }}
                  />
                </label>
                {heroUrl && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={handleHeroRemove}
                    disabled={heroUploading || heroDeleting}
                  >
                    {heroDeleting ? (
                      <Loader2 className="animate-spin" style={{ height: 14, width: 14 }} />
                    ) : (
                      <>
                        <Trash2 strokeWidth={1.9} /> Remove
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      <div className="card-head" style={{ marginBottom: 0 }}>
        <div className="card-title" style={{ fontSize: 13, color: "var(--text)" }}>
          Stories blocks
        </div>
      </div>
      <div className="head-actions" style={{ margin: "12px 0 16px" }}>
        <button type="button" className="btn btn-ghost btn-sm" onClick={handleAddText} disabled={adding !== null}>
          {adding === "text" ? <Loader2 className="animate-spin" style={{ height: 14, width: 14 }} /> : <Type strokeWidth={1.9} />}
          Add text
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={handleAddVideo} disabled={adding !== null}>
          {adding === "video" ? <Loader2 className="animate-spin" style={{ height: 14, width: 14 }} /> : <Video strokeWidth={1.9} />}
          Add video
        </button>
        <label className="btn btn-ghost btn-sm" style={{ cursor: "pointer" }}>
          <Upload strokeWidth={1.9} />
          {adding === "image" ? "Uploading…" : "Add image"}
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            disabled={adding !== null}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleAddImage(f);
              e.target.value = "";
            }}
          />
        </label>
      </div>

      {loading ? (
        <div className="sec-note" style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Loader2 className="animate-spin" style={{ height: 16, width: 16 }} />
          Loading…
        </div>
      ) : blocks.length === 0 ? (
        <section className="card">
          <p className="sec-note" style={{ textAlign: "center", padding: "24px 0" }}>
            No blocks yet. Add text, images, or videos above to build the Stories page.
          </p>
        </section>
      ) : (
        blocks.map((block, index) => {
          const typeLabel = block.type === "text" ? "Text" : block.type === "image" ? "Image" : "Video";
          const TypeIcon = block.type === "text" ? Type : block.type === "image" ? ImageIcon : Video;
          return (
            <div className="blk" key={block.id}>
              <div className="blk-head">
                <span className="t">
                  <TypeIcon strokeWidth={1.9} />#{index + 1} {typeLabel}
                </span>
                <div className="rowicon-btn">
                  {block.type !== "image" && editingId !== block.id && (
                    <button type="button" className="iconlink" title="Edit" onClick={() => startEdit(block)}>
                      <Pencil strokeWidth={1.9} />
                    </button>
                  )}
                  <button
                    type="button"
                    className="iconlink danger"
                    title="Remove"
                    onClick={() => handleDelete(block.id)}
                    disabled={deleting !== null}
                  >
                    {deleting === block.id ? (
                      <Loader2 className="animate-spin" style={{ height: 15, width: 15 }} />
                    ) : (
                      <Trash2 strokeWidth={1.9} />
                    )}
                  </button>
                </div>
              </div>
              <div className="blk-body">
                {editingId === block.id ? (
                  <div className="dfield">
                    <textarea value={editContent} onChange={(e) => setEditContent(e.target.value)} rows={4} />
                    <div className="row" style={{ display: "flex", gap: 8, marginTop: 8 }}>
                      <button type="button" className="btn btn-primary btn-sm" onClick={saveEdit}>
                        Save
                      </button>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditingId(null)}>
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : block.type === "text" ? (
                  <p style={{ whiteSpace: "pre-wrap" }}>{block.content || "(empty)"}</p>
                ) : block.type === "image" && block.image_url ? (
                  <div className="imgbox" style={{ width: 220 }}>
                    <img src={block.image_url} alt="Block" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  </div>
                ) : block.type === "video" ? (
                  <p className="cell-mono" style={{ fontSize: 12.5, wordBreak: "break-all" }}>
                    {block.content || "(no URL)"}
                  </p>
                ) : null}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
