import { createFileRoute, notFound, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { TEMPLATES, getTemplate } from "@/lib/templates";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Trash2, Plus, Copy, ExternalLink, Eye, Pencil } from "lucide-react";
import { toast } from "sonner";
import { getInviteByToken, updateInvite, uploadMedia } from "@/lib/invites.functions";
import type { EventKind, InviteData, InviteEvent } from "@/lib/invite-types";

export const Route = createFileRoute("/edit/$token")({
  loader: async ({ params }) => {
    const { invite } = await getInviteByToken({ data: { token: params.token } });
    if (!invite) throw notFound();
    return { invite };
  },
  head: () => ({ meta: [{ title: "Edit your wedding invite — Shaadi Invite" }] }),
  component: Editor,
  notFoundComponent: () => (
    <div className="min-h-screen flex items-center justify-center px-6 text-center">
      <div>
        <h1 className="font-display text-4xl text-primary">Edit link not valid</h1>
        <p className="mt-3 text-muted-foreground">This edit link doesn't exist or has been removed.</p>
        <Link to="/" className="mt-6 inline-block text-primary underline">Start a new invite</Link>
      </div>
    </div>
  ),
});

const EVENT_KINDS: EventKind[] = ["Mehendi", "Haldi", "Sangeet", "Wedding", "Reception"];

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => {
      const s = String(r.result);
      resolve(s.split(",")[1] || "");
    };
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

function Editor() {
  const { invite } = Route.useLoaderData();
  const { token } = Route.useParams();
  const [data, setData] = useState<InviteData>(invite.data);
  const [slug, setSlug] = useState(invite.slug);
  const [published, setPublished] = useState(invite.published);
  const [templateId, setTemplateId] = useState<string>(invite.templateId);
  const [showPreview, setShowPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const Template = getTemplate(templateId).component;
  const debounceRef = useRef<number | null>(null);
  const firstRender = useRef(true);

  const publicUrl = useMemo(() => {
    if (typeof window === "undefined") return "";
    return `${window.location.origin}/i/${slug}`;
  }, [slug]);

  // Debounced autosave on data changes
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(async () => {
      setSaving(true);
      const res = await updateInvite({ data: { token, data: data as never } });
      setSaving(false);
      if (!res.ok) toast.error(res.error);
    }, 800);
    return () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
    };
  }, [data, token]);

  const updateData = (patch: Partial<InviteData>) => setData((d) => ({ ...d, ...patch }));

  const updateEvent = (id: string, patch: Partial<InviteEvent>) =>
    setData((d) => ({ ...d, events: d.events.map((e) => (e.id === id ? { ...e, ...patch } : e)) }));

  const removeEvent = (id: string) =>
    setData((d) => ({ ...d, events: d.events.filter((e) => e.id !== id) }));

  const addEvent = () =>
    setData((d) => ({
      ...d,
      events: [...d.events, { id: uid(), kind: "Mehendi", date: "", time: "18:00", venue: "", address: "" }],
    }));

  const removePhoto = (id: string) =>
    setData((d) => ({ ...d, gallery: d.gallery.filter((p) => p.id !== id) }));

  const onUpload = async (files: FileList | null, target: "hero" | "gallery") => {
    if (!files || files.length === 0) return;
    const arr = Array.from(files);
    toast.info(`Uploading ${arr.length} ${arr.length === 1 ? "photo" : "photos"}…`);
    for (const file of arr) {
      const base64 = await fileToBase64(file);
      const res = await uploadMedia({
        data: { token, fileName: file.name, contentBase64: base64, contentType: file.type || "image/jpeg" },
      });
      if (!res.ok) {
        toast.error(res.error);
        continue;
      }
      if (target === "hero") {
        setData((d) => ({ ...d, heroPhoto: res.url }));
        break;
      } else {
        setData((d) => ({ ...d, gallery: [...d.gallery, { id: uid(), url: res.url }] }));
      }
    }
    toast.success("Uploaded");
  };

  const saveSlug = async () => {
    const res = await updateInvite({ data: { token, slug } });
    if (!res.ok) {
      toast.error(res.error);
    } else {
      setSlug(res.slug);
      toast.success("URL updated");
    }
  };

  const togglePublished = async (val: boolean) => {
    setPublished(val);
    const res = await updateInvite({ data: { token, published: val } });
    if (!res.ok) toast.error(res.error);
  };

  const copyLink = (url: string) => {
    navigator.clipboard.writeText(url);
    toast.success("Copied to clipboard");
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Top bar */}
      <header className="sticky top-0 z-40 bg-background/95 backdrop-blur border-b border-border">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center gap-3 justify-between">
          <Link to="/" className="font-display text-xl text-primary">Shaadi Invite</Link>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            {saving ? "Saving…" : "All changes saved"}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => copyLink(publicUrl)}>
              <Copy className="h-3.5 w-3.5 mr-1.5" /> Copy link
            </Button>
            <Button asChild size="sm">
              <a href={`/i/${slug}`} target="_blank" rel="noreferrer">
                <ExternalLink className="h-3.5 w-3.5 mr-1.5" /> View
              </a>
            </Button>
          </div>
        </div>
        {/* Mobile preview toggle */}
        <div className="lg:hidden border-t border-border bg-secondary/40">
          <div className="max-w-7xl mx-auto px-4 py-2 flex gap-2">
            <Button size="sm" variant={showPreview ? "outline" : "default"} className="flex-1" onClick={() => setShowPreview(false)}>
              <Pencil className="h-3.5 w-3.5 mr-1.5" /> Edit
            </Button>
            <Button size="sm" variant={showPreview ? "default" : "outline"} className="flex-1" onClick={() => setShowPreview(true)}>
              <Eye className="h-3.5 w-3.5 mr-1.5" /> Preview
            </Button>
          </div>
        </div>
      </header>

      <div className="grid lg:grid-cols-2 gap-0">
        {/* Editor panel */}
        <section className={`${showPreview ? "hidden" : "block"} lg:block border-r border-border`}>
          <div className="max-w-xl mx-auto p-6">
            {/* Save edit-link warning */}
            <Card className="p-4 mb-6 bg-accent/10 border-accent/40">
              <p className="text-sm font-medium text-primary">📌 Save this edit link!</p>
              <p className="text-xs text-muted-foreground mt-1 break-all">
                {typeof window !== "undefined" ? window.location.href : ""}
              </p>
              <Button
                size="sm"
                variant="outline"
                className="mt-2"
                onClick={() => copyLink(typeof window !== "undefined" ? window.location.href : "")}
              >
                <Copy className="h-3.5 w-3.5 mr-1.5" /> Copy edit link
              </Button>
            </Card>

            <Tabs defaultValue="couple">
              <TabsList className="w-full">
                <TabsTrigger value="couple" className="flex-1">Couple</TabsTrigger>
                <TabsTrigger value="events" className="flex-1">Events</TabsTrigger>
                <TabsTrigger value="gallery" className="flex-1">Gallery</TabsTrigger>
                <TabsTrigger value="settings" className="flex-1">Settings</TabsTrigger>
              </TabsList>

              <TabsContent value="couple" className="space-y-4 mt-6">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="bride">Bride's name</Label>
                    <Input id="bride" value={data.brideName} onChange={(e) => updateData({ brideName: e.target.value })} />
                  </div>
                  <div>
                    <Label htmlFor="groom">Groom's name</Label>
                    <Input id="groom" value={data.groomName} onChange={(e) => updateData({ groomName: e.target.value })} />
                  </div>
                </div>
                <div>
                  <Label htmlFor="tagline">Tagline / message</Label>
                  <Textarea id="tagline" value={data.tagline} onChange={(e) => updateData({ tagline: e.target.value })} rows={3} />
                </div>
                <div>
                  <Label htmlFor="weddingDate">Wedding date</Label>
                  <Input
                    id="weddingDate"
                    type="date"
                    value={data.weddingDate ?? ""}
                    onChange={(e) => updateData({ weddingDate: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Hero photo</Label>
                  <Input type="file" accept="image/*" onChange={(e) => onUpload(e.target.files, "hero")} />
                  {data.heroPhoto && (
                    <img src={data.heroPhoto} alt="" className="mt-2 rounded-md max-h-40 object-cover" />
                  )}
                </div>
              </TabsContent>

              <TabsContent value="events" className="space-y-4 mt-6">
                {data.events.map((ev) => (
                  <Card key={ev.id} className="p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <Select value={ev.kind} onValueChange={(v) => updateEvent(ev.id, { kind: v as EventKind })}>
                        <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {EVENT_KINDS.map((k) => <SelectItem key={k} value={k}>{k}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <Button size="icon" variant="ghost" onClick={() => removeEvent(ev.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label>Date</Label>
                        <Input type="date" value={ev.date} onChange={(e) => updateEvent(ev.id, { date: e.target.value })} />
                      </div>
                      <div>
                        <Label>Time</Label>
                        <Input type="time" value={ev.time} onChange={(e) => updateEvent(ev.id, { time: e.target.value })} />
                      </div>
                    </div>
                    <div>
                      <Label>Venue</Label>
                      <Input value={ev.venue} onChange={(e) => updateEvent(ev.id, { venue: e.target.value })} />
                    </div>
                    <div>
                      <Label>Address</Label>
                      <Input value={ev.address} onChange={(e) => updateEvent(ev.id, { address: e.target.value })} />
                    </div>
                    <div>
                      <Label>Google Maps link (optional)</Label>
                      <Input value={ev.mapUrl ?? ""} onChange={(e) => updateEvent(ev.id, { mapUrl: e.target.value })} placeholder="https://maps.google.com/..." />
                    </div>
                    <div>
                      <Label>Note (e.g. dress code)</Label>
                      <Input value={ev.note ?? ""} onChange={(e) => updateEvent(ev.id, { note: e.target.value })} />
                    </div>
                  </Card>
                ))}
                <Button variant="outline" onClick={addEvent} className="w-full">
                  <Plus className="h-4 w-4 mr-1" /> Add event
                </Button>
              </TabsContent>

              <TabsContent value="gallery" className="space-y-4 mt-6">
                <div>
                  <Label>Add photos</Label>
                  <Input type="file" accept="image/*" multiple onChange={(e) => onUpload(e.target.files, "gallery")} />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {data.gallery.map((p) => (
                    <div key={p.id} className="relative group">
                      <img src={p.url} alt="" className="aspect-square w-full object-cover rounded-md" />
                      <button
                        onClick={() => removePhoto(p.id)}
                        className="absolute top-1 right-1 h-7 w-7 rounded-full bg-background/90 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                        aria-label="Remove"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
                {data.gallery.length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-6">No photos yet.</p>
                )}
              </TabsContent>

              <TabsContent value="settings" className="space-y-6 mt-6">
                <div>
                  <Label>Template</Label>
                  <p className="text-xs text-muted-foreground mb-3">Switch designs anytime — your content stays.</p>
                  <div className="grid grid-cols-2 gap-3">
                    {TEMPLATES.map((t) => {
                      const active = templateId === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={async () => {
                            setTemplateId(t.id);
                            const res = await updateInvite({ data: { token, templateId: t.id } });
                            if (!res.ok) toast.error(res.error);
                          }}
                          className={`text-left rounded-lg overflow-hidden border-2 transition-all ${
                            active ? "border-primary shadow-[var(--shadow-elegant)]" : "border-border hover:border-accent"
                          }`}
                        >
                          <div className="aspect-[3/4] bg-muted overflow-hidden">
                            <img src={t.thumbnail} alt={t.name} className="h-full w-full object-cover" loading="lazy" />
                          </div>
                          <div className="p-2">
                            <p className="text-sm font-medium text-primary truncate">{t.name}</p>
                            <p className="text-xs text-muted-foreground truncate">{t.tagline}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <Label htmlFor="slug">Your invite URL</Label>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs text-muted-foreground">/i/</span>
                    <Input id="slug" value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase())} className="flex-1" />
                    <Button size="sm" onClick={saveSlug}>Save</Button>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2 break-all">{publicUrl}</p>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Published</Label>
                    <p className="text-xs text-muted-foreground">Turn off to hide your invite from guests.</p>
                  </div>
                  <Switch checked={published} onCheckedChange={togglePublished} />
                </div>
              </TabsContent>
            </Tabs>
          </div>
        </section>

        {/* Preview panel */}
        <section className={`${showPreview ? "block" : "hidden"} lg:block lg:sticky lg:top-[60px] lg:h-[calc(100vh-60px)] lg:overflow-y-auto`}>
          <div className="bg-background">
            <Template data={data} />
          </div>
        </section>
      </div>
    </div>
  );
}
