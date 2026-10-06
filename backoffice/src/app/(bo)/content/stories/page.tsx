"use client";

import { useCallback, useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import {
  getStoriesBlocks,
  createStoriesBlockText,
  createStoriesBlockVideo,
  createStoriesBlockImage,
  updateStoriesBlock,
  deleteStoriesBlock,
  type StoriesBlock,
} from "@/lib/stories-blocks";
import { getSiteImagesList, uploadSiteImage, deleteSiteImage } from "@/lib/site-images";
import { storefrontBaseUrl } from "@/lib/urls";
import { Upload, Trash2, Loader2, Type, Video, ExternalLink } from "lucide-react";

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
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-600">
          Add text, images, and videos to the storefront Stories page. Blocks appear in order.
        </p>
        <a
          href={`${storefrontUrl}/stories`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-sm text-indigo-600 hover:text-indigo-700"
        >
          View Stories page <ExternalLink className="h-4 w-4" />
        </a>
      </div>

      {error && (
        <div className="rounded-md bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Stories hero image</CardTitle>
          <p className="text-sm text-gray-500">Hero banner shown at the top of the Stories page.</p>
        </CardHeader>
        <CardContent>
          {heroLoading ? (
            <div className="flex items-center gap-2 text-gray-500">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading…
            </div>
          ) : (
            <div className="flex flex-wrap items-start gap-3">
              <div className="aspect-video w-full max-w-[200px] bg-gray-100 rounded-md overflow-hidden flex items-center justify-center min-h-[80px]">
                {heroUrl ? (
                  <img src={heroUrl} alt="" className="w-full h-full object-contain" />
                ) : (
                  <span className="text-gray-400 text-sm">No image</span>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 cursor-pointer">
                  <Upload className="h-4 w-4" />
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
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleHeroRemove}
                    disabled={heroUploading || heroDeleting}
                  >
                    {heroDeleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Trash2 className="h-4 w-4" /> Remove</>}
                  </Button>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <div>
        <h3 className="text-sm font-medium text-gray-900 mb-2">Stories blocks</h3>
        <div className="flex flex-wrap gap-2 mb-4">
          <Button variant="outline" size="sm" onClick={handleAddText} disabled={adding !== null}>
            {adding === "text" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Type className="h-4 w-4" />}
            Add text
          </Button>
          <Button variant="outline" size="sm" onClick={handleAddVideo} disabled={adding !== null}>
            {adding === "video" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Video className="h-4 w-4" />}
            Add video
          </Button>
          <label className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 cursor-pointer">
            <Upload className="h-4 w-4" />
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
          <div className="flex items-center gap-2 text-gray-500">
            <Loader2 className="h-5 w-5 animate-spin" />
            Loading…
          </div>
        ) : blocks.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-gray-500">
              No blocks yet. Add text, images, or videos above to build the Stories page.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {blocks.map((block, index) => (
              <Card key={block.id}>
                <CardHeader className="flex flex-row items-center justify-between gap-4 pb-2">
                  <CardTitle className="text-sm">
                    #{index + 1} {block.type === "text" ? "Text" : block.type === "image" ? "Image" : "Video"}
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    {block.type !== "image" && (
                      <Button variant="ghost" size="sm" onClick={() => startEdit(block)}>
                        Edit
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDelete(block.id)}
                      disabled={deleting !== null}
                    >
                      {deleting === block.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Trash2 className="h-4 w-4" /> Remove</>}
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {editingId === block.id ? (
                    <div>
                      <textarea
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm min-h-[100px]"
                        rows={4}
                      />
                      <div className="mt-2 flex gap-2">
                        <Button size="sm" onClick={saveEdit}>
                          Save
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => setEditingId(null)}>
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : block.type === "text" ? (
                    <p className="text-sm text-gray-700 whitespace-pre-wrap">{block.content || "(empty)"}</p>
                  ) : block.type === "image" && block.image_url ? (
                    <div className="flex items-start gap-4">
                      <img
                        src={block.image_url}
                        alt="Block"
                        className="w-40 h-28 object-cover rounded-md border border-gray-200"
                      />
                    </div>
                  ) : block.type === "video" ? (
                    <p className="text-sm text-gray-600 break-all">{block.content || "(no URL)"}</p>
                  ) : null}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
