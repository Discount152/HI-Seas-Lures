import { apiGet, apiPostFormData, apiPatch, apiDelete } from "@/bo/lib/api";

export type StoriesBlock = {
  id: number;
  type: "text" | "image" | "video";
  content: string;
  image_url: string | null;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
};

export async function getStoriesBlocks(): Promise<{ status: number; data: { blocks: StoriesBlock[] } | null }> {
  const { status, data } = await apiGet<{ blocks: StoriesBlock[] }>("/bo/api/stories-blocks");
  return { status, data };
}

export async function createStoriesBlockText(content: string): Promise<{ status: number; data: StoriesBlock | { detail?: string } | null }> {
  const form = new FormData();
  form.append("type", "text");
  form.append("content", content);
  const { status, data } = await apiPostFormData<StoriesBlock | { detail?: string }>("/bo/api/stories-blocks", form);
  return { status, data };
}

export async function createStoriesBlockVideo(url: string): Promise<{ status: number; data: StoriesBlock | { detail?: string } | null }> {
  const form = new FormData();
  form.append("type", "video");
  form.append("content", url);
  const { status, data } = await apiPostFormData<StoriesBlock | { detail?: string }>("/bo/api/stories-blocks", form);
  return { status, data };
}

export async function createStoriesBlockImage(file: File): Promise<{ status: number; data: StoriesBlock | { detail?: string } | null }> {
  const form = new FormData();
  form.append("type", "image");
  form.append("file", file);
  const { status, data } = await apiPostFormData<StoriesBlock | { detail?: string }>("/bo/api/stories-blocks", form);
  return { status, data };
}

export async function updateStoriesBlock(
  id: number,
  payload: { content?: string; sort_order?: number }
): Promise<{ status: number; data: StoriesBlock | { detail?: string } | null }> {
  const { status, data } = await apiPatch<StoriesBlock | { detail?: string }>(`/bo/api/stories-blocks/${id}`, payload);
  return { status, data };
}

export async function deleteStoriesBlock(id: number): Promise<{ status: number }> {
  const { status } = await apiDelete(`/bo/api/stories-blocks/${id}`);
  return { status };
}
