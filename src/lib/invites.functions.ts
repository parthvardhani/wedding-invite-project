import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { defaultInviteData, type InviteData } from "@/lib/invite-types";

function randomToken(len = 24) {
  const chars = "abcdefghijkmnpqrstuvwxyz23456789";
  let s = "";
  const arr = new Uint32Array(len);
  crypto.getRandomValues(arr);
  for (let i = 0; i < len; i++) s += chars[arr[i] % chars.length];
  return s;
}

function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

const createSchema = z
  .object({ templateId: z.string().min(1).max(40).optional() })
  .optional();

export const createInvite = createServerFn({ method: "POST" })
  .inputValidator((d: { templateId?: string } | undefined) => createSchema.parse(d))
  .handler(async ({ data }) => {
    const editToken = randomToken(28);
    const slug = `invite-${randomToken(8)}`;
    const templateId = data?.templateId ?? "royal-marigold";

    const { data: row, error } = await supabaseAdmin
      .from("invites")
      .insert({
        slug,
        edit_token: editToken,
        data: defaultInviteData as never,
        published: true,
        template_id: templateId,
      })
      .select("slug, edit_token")
      .single();

    if (error || !row) {
      console.error("createInvite error", error);
      throw new Error("Failed to create invite");
    }
    return { slug: row.slug, editToken: row.edit_token };
  });

export const getInviteByToken = createServerFn({ method: "GET" })
  .inputValidator((d: { token: string }) => z.object({ token: z.string().min(8) }).parse(d))
  .handler(async ({ data }) => {
    const { data: row, error } = await supabaseAdmin
      .from("invites")
      .select("slug, edit_token, data, published, recovery_email, template_id")
      .eq("edit_token", data.token)
      .maybeSingle();
    if (error) {
      console.error(error);
      throw new Error("Failed to load invite");
    }
    if (!row) return { invite: null };
    return {
      invite: {
        slug: row.slug,
        editToken: row.edit_token,
        published: row.published,
        recoveryEmail: row.recovery_email,
        templateId: (row as { template_id?: string }).template_id ?? "royal-marigold",
        data: (row.data as unknown as InviteData) ?? defaultInviteData,
      },
    };
  });

export const getPublicInvite = createServerFn({ method: "GET" })
  .inputValidator((d: { slug: string }) => z.object({ slug: z.string().min(1) }).parse(d))
  .handler(async ({ data }) => {
    const { data: row, error } = await supabaseAdmin
      .from("invites")
      .select("slug, data, published, template_id")
      .eq("slug", data.slug)
      .maybeSingle();
    if (error) {
      console.error(error);
      throw new Error("Failed to load invite");
    }
    if (!row || !row.published) return { invite: null };
    return {
      invite: {
        slug: row.slug,
        templateId: (row as { template_id?: string }).template_id ?? "royal-marigold",
        data: (row.data as unknown as InviteData) ?? defaultInviteData,
      },
    };
  });

const updateSchema = z.object({
  token: z.string().min(8),
  data: z.any().optional(),
  slug: z.string().min(2).max(60).regex(/^[a-z0-9-]+$/, "lowercase letters, numbers, hyphens only").optional(),
  published: z.boolean().optional(),
  recoveryEmail: z.string().email().optional().nullable(),
  templateId: z.string().min(1).max(40).optional(),
});

export const updateInvite = createServerFn({ method: "POST" })
  .inputValidator((input) => updateSchema.parse(input))
  .handler(async ({ data }) => {
    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (data.data !== undefined) patch.data = data.data;
    if (data.slug !== undefined) patch.slug = slugify(data.slug);
    if (data.published !== undefined) patch.published = data.published;
    if (data.recoveryEmail !== undefined) patch.recovery_email = data.recoveryEmail;
    if (data.templateId !== undefined) patch.template_id = data.templateId;

    const { data: row, error } = await supabaseAdmin
      .from("invites")
      .update(patch as never)
      .eq("edit_token", data.token)
      .select("slug")
      .maybeSingle();

    if (error) {
      if (error.code === "23505") {
        return { ok: false as const, error: "That URL is taken — try another." };
      }
      console.error(error);
      return { ok: false as const, error: "Could not save changes." };
    }
    if (!row) return { ok: false as const, error: "Invite not found." };
    return { ok: true as const, slug: row.slug };
  });

const uploadSchema = z.object({
  token: z.string().min(8),
  fileName: z.string().min(1),
  contentBase64: z.string().min(1),
  contentType: z.string().min(1),
});

export const uploadMedia = createServerFn({ method: "POST" })
  .inputValidator((input) => uploadSchema.parse(input))
  .handler(async ({ data }) => {
    const { data: invite } = await supabaseAdmin
      .from("invites")
      .select("id")
      .eq("edit_token", data.token)
      .maybeSingle();
    if (!invite) return { ok: false as const, error: "Invalid edit link." };

    const buffer = Buffer.from(data.contentBase64, "base64");
    const ext = data.fileName.split(".").pop() || "jpg";
    const path = `${invite.id}/${Date.now()}-${randomToken(6)}.${ext}`;

    const { error } = await supabaseAdmin.storage
      .from("invite-media")
      .upload(path, buffer, { contentType: data.contentType, upsert: false });
    if (error) {
      console.error("upload error", error);
      return { ok: false as const, error: "Upload failed." };
    }
    const { data: pub } = supabaseAdmin.storage.from("invite-media").getPublicUrl(path);
    return { ok: true as const, url: pub.publicUrl };
  });
