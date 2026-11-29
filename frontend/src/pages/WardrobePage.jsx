import { useState, useEffect, useRef } from "react";
import {
  getItems,
  createItem,
  updateItem,
  deleteItem,
  imageUrl,
} from "../services/api";
import {
  Plus,
  Pencil,
  Trash2,
  X,
  Search,
  Shirt,
  RefreshCw,
  Camera,
  Upload,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
} from "lucide-react";

const emptyForm = {
  name: "",
  type: "",
  color: "",
  style: "",
  status: "clean",
};

const types = ["Top", "Bottom", "Outerwear", "Shoes", "Accessory"];
const styles = ["Casual", "Formal", "Sporty", "Streetwear"];

const COLOR_MAP = {
  black: "#1f2937",
  white: "#e2e8f0",
  gray: "#9ca3af",
  grey: "#9ca3af",
  red: "#dc2626",
  pink: "#f472b6",
  blue: "#3b82f6",
  navy: "#1e3a8a",
  green: "#16a34a",
  yellow: "#facc15",
  brown: "#78350f",
  beige: "#d9c3a0",
  cream: "#efe3c8",
  purple: "#9333ea",
  orange: "#f97316",
};

function colorSwatch(name) {
  return COLOR_MAP[String(name || "").toLowerCase().trim()] || null;
}

// STATUS BADGE: puti ang background, kulay ang border, tuldok, at text
const STATUS = {
  clean: {
    label: "Clean",
    classes: "border-status-clean text-status-clean-text",
    dot: "bg-status-clean",
  },
  worn: {
    label: "Currently Worn",
    classes: "border-status-worn text-status-worn-text",
    dot: "bg-status-worn",
  },
  laundry: {
    label: "In Laundry",
    classes: "border-status-laundry text-status-laundry-text",
    dot: "bg-status-laundry",
  },
};

function StatusBadge({ status }) {
  const current = STATUS[status] || {
    label: status || "Unknown",
    classes: "border-line text-muted",
    dot: "bg-muted",
  };

  return (
    <span
      className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full border bg-card px-3 py-1 text-xs font-semibold ${current.classes}`}
    >
      <span className={`h-2 w-2 rounded-full ${current.dot}`} />
      {current.label}
    </span>
  );
}

// Litrato ng damit, o placeholder kapag wala pa
function ItemPhoto({ item, iconSize = 40 }) {
  if (item.image_url) {
    return (
      <img
        src={imageUrl(item.image_url)}
        alt={item.name}
        loading="lazy"
        className="h-full w-full object-cover"
      />
    );
  }

  const swatch = colorSwatch(item.color);
  return (
    <div className="flex h-full w-full items-center justify-center bg-brand-soft">
      <Shirt
        size={iconSize}
        strokeWidth={1.5}
        style={swatch ? { color: swatch } : undefined}
        className={swatch ? "" : "text-accent"}
      />
    </div>
  );
}

// Hanger na nakasabit sa rod
function Hanger() {
  return (
    <svg
      viewBox="0 0 100 50"
      className="h-14 w-28 text-muted"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M50 26 V18 C50 14 58 14 58 9 C58 3 49 3 46 8" />
      <path d="M50 26 L8 44 H92 Z" />
    </svg>
  );
}

/* ---------- PHOTO HELPERS ---------- */
// Pinaliliit ang litrato (max 1000px) para magaan i-upload
async function resizeImage(file, maxSize = 1000) {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);

    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    if (bitmap.close) bitmap.close();

    const blob = await new Promise((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.85)
    );
    return blob ? new File([blob], "photo.jpg", { type: "image/jpeg" }) : file;
  } catch {
    return file;
  }
}

function CameraModal({ onCapture, onClose }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "environment" }, audio: false })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) videoRef.current.srcObject = stream;
      })
      .catch(() => {
        setError(
          "Cannot open the camera. Allow camera permission, or upload a photo instead."
        );
      });

    return () => {
      cancelled = true;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  function capture() {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;

    const scale = Math.min(1, 1000 / Math.max(video.videoWidth, video.videoHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (blob) onCapture(new File([blob], "photo.jpg", { type: "image/jpeg" }));
      },
      "image/jpeg",
      0.85
    );
  }

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-md rounded-3xl bg-card p-5 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-lg font-bold text-ink">Take a photo</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close camera"
            className="rounded-full border border-line p-2 text-ink hover:bg-brand-soft"
          >
            <X size={18} />
          </button>
        </div>

        {error ? (
          <p className="rounded-lg bg-red-100 p-3 text-sm text-red-700">{error}</p>
        ) : (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            onLoadedMetadata={() => setReady(true)}
            className="w-full rounded-2xl bg-black"
          />
        )}

        <p className="mt-3 text-xs text-muted">
          Tip: lay the clothing flat on a plain, bright surface.
        </p>

        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={capture}
            disabled={!ready}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 font-semibold text-white transition hover:bg-brand-hover disabled:opacity-50"
          >
            <Camera size={18} />
            Capture
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-line bg-page px-4 py-3 font-semibold text-ink hover:bg-brand-soft"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

function PhotoPicker({ file, existingUrl, removed, onFile, onRemove }) {
  const uploadRef = useRef(null);
  const captureRef = useRef(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [preview, setPreview] = useState(null);

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const shown = preview || (!removed && existingUrl ? imageUrl(existingUrl) : null);

  async function handleFile(e) {
    const chosen = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!chosen) return;
    if (!chosen.type.startsWith("image/")) {
      alert("Please choose an image file.");
      return;
    }
    onFile(await resizeImage(chosen));
  }

  function takePhoto() {
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      setCameraOpen(true);
    } else if (captureRef.current) {
      captureRef.current.click();
    }
  }

  const buttonClass =
    "flex items-center gap-2 rounded-xl border border-line bg-page px-3 py-2 text-sm font-semibold text-ink transition hover:bg-brand-soft";

  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-ink">
        Photo (optional)
      </label>

      <div className="mx-auto aspect-[3/4] w-full max-w-[220px] overflow-hidden rounded-2xl border border-dashed border-line bg-brand-soft">
        {shown ? (
          <img src={shown} alt="Clothing preview" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 p-4 text-center text-muted">
            <Camera size={30} />
            <p className="text-xs">
              Take a photo of your clothing. A plain background works best.
            </p>
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-wrap justify-center gap-2">
        <button type="button" onClick={takePhoto} className={buttonClass}>
          <Camera size={16} /> Take photo
        </button>
        <button
          type="button"
          onClick={() => uploadRef.current && uploadRef.current.click()}
          className={buttonClass}
        >
          <Upload size={16} /> Upload
        </button>
        {shown && (
          <button
            type="button"
            onClick={onRemove}
            className={`${buttonClass} text-rose-600`}
          >
            <Trash2 size={16} /> Remove
          </button>
        )}
      </div>

      <input
        ref={uploadRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFile}
      />
      <input
        ref={captureRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleFile}
      />

      {cameraOpen && (
        <CameraModal
          onClose={() => setCameraOpen(false)}
          onCapture={(captured) => {
            setCameraOpen(false);
            onFile(captured);
          }}
        />
      )}
    </div>
  );
}

/* ---------- PAGE ---------- */
export default function WardrobePage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState("closet");
  const [filters, setFilters] = useState({
    search: "",
    type: "",
    color: "",
    status: "",
  });
  const [selectedId, setSelectedId] = useState(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [photoFile, setPhotoFile] = useState(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const railRef = useRef(null);
  const itemRefs = useRef({});

  // READ ITEMS
  async function fetchItems() {
    try {
      const response = await getItems({
        search: filters.search || undefined,
        type: filters.type || undefined,
        color: filters.color || undefined,
        status: filters.status || undefined,
      });
      setItems(response.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchItems();
  }, [filters]);

  const selected = items.find((item) => item.id === selectedId) || null;
  const selectedIndex = items.findIndex((item) => item.id === selectedId);

  /* ----- closet navigation ----- */
  function scrollToItem(id) {
    const node = itemRefs.current[id];
    if (node) {
      node.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
  }

  function selectItem(id) {
    setSelectedId(id);
    scrollToItem(id);
  }

  function moveSelection(direction) {
    if (items.length === 0) return;
    let index;
    if (selectedIndex === -1) {
      index = direction > 0 ? 0 : items.length - 1;
    } else {
      index = Math.min(Math.max(selectedIndex + direction, 0), items.length - 1);
    }
    selectItem(items[index].id);
  }

  function scrollRail(direction) {
    const rail = railRef.current;
    if (rail) {
      rail.scrollBy({ left: direction * rail.clientWidth * 0.8, behavior: "smooth" });
    }
  }

  function handleRailKey(e) {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      moveSelection(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      moveSelection(-1);
    }
  }

  /* ----- filters ----- */
  function handleFilter(e) {
    setFilters({ ...filters, [e.target.name]: e.target.value });
  }

  /* ----- add / edit form ----- */
  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function openAdd() {
    setEditing(null);
    setForm(emptyForm);
    setPhotoFile(null);
    setRemovePhoto(false);
    setFormError("");
    setFormOpen(true);
  }

  function openEdit(item) {
    setEditing(item);
    setForm({
      name: item.name,
      type: item.type,
      color: item.color,
      style: item.style || "",
      status: item.status,
    });
    setPhotoFile(null);
    setRemovePhoto(false);
    setFormError("");
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setEditing(null);
    setPhotoFile(null);
    setRemovePhoto(false);
    setFormError("");
  }

  // CREATE AND UPDATE
  async function handleSubmit(e) {
    e.preventDefault();
    setFormError("");

    if (!form.name.trim() || !form.type || !form.color.trim()) {
      setFormError("Name, type, and color are required.");
      return;
    }

    const data = new FormData();
    data.append("name", form.name.trim());
    data.append("type", form.type);
    data.append("color", form.color.trim());
    data.append("style", form.style);
    data.append("status", form.status);
    if (photoFile) data.append("image", photoFile);
    else if (removePhoto) data.append("remove_image", "true");

    setSaving(true);
    try {
      if (editing) {
        await updateItem(editing.id, data);
      } else {
        await createItem(data);
      }
      closeForm();
      fetchItems();
    } catch (error) {
      console.error(error);
      setFormError(error.response?.data?.message || "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  // DELETE ITEM
  async function handleDelete(item) {
    if (!window.confirm(`Delete "${item.name}"?`)) return;

    try {
      await deleteItem(item.id);
      if (selectedId === item.id) setSelectedId(null);
      fetchItems();
    } catch (error) {
      console.error(error);
      alert("Unable to delete item.");
    }
  }

  const inputClass =
    "w-full rounded-xl border border-line bg-page px-4 py-3 text-ink outline-none transition focus:border-accent focus:ring-2 focus:ring-brand/20";

  const chipClass = (active) =>
    `rounded-full border px-4 py-1.5 text-sm font-semibold transition ${
      active
        ? "border-brand bg-brand text-white"
        : "border-line bg-card text-muted hover:bg-brand-soft"
    }`;

  return (
    <main className="relative mx-auto min-h-screen max-w-7xl overflow-hidden p-6">
      <div className="pointer-events-none absolute -right-20 top-10 h-64 w-64 rounded-full bg-brand-soft/50 blur-3xl" />

      <div className="relative space-y-6">
        {/* PAGE HEADER */}
        <section className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="mb-2 text-sm font-semibold uppercase tracking-[0.2em] text-accent">
              Your Personal Collection
            </p>
            <h1 className="text-3xl font-bold text-ink md:text-4xl">
              My Wardrobe
            </h1>
            <p className="mt-2 text-muted">
              Browse your closet and keep track of what you wear.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 rounded-2xl border border-line bg-card px-4 py-2.5 shadow-sm">
              <Shirt size={20} className="text-accent" />
              <div>
                <p className="text-lg font-bold leading-none text-ink">
                  {items.length}
                </p>
                <p className="text-xs text-muted">Items found</p>
              </div>
            </div>

            <button
              type="button"
              onClick={openAdd}
              className="flex items-center gap-2 rounded-xl bg-brand px-5 py-3 font-semibold text-white shadow-lg shadow-brand/20 transition hover:bg-brand-hover"
            >
              <Plus size={18} />
              Add Clothing
            </button>
          </div>
        </section>

        {/* SEARCH, FILTERS, AND VIEW TOGGLE */}
        <section className="rounded-2xl border border-line/70 bg-card/80 p-5 shadow-sm backdrop-blur-xl">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Search size={19} className="text-accent" />
              <h2 className="font-bold text-ink">Search and Filter</h2>
            </div>

            <div className="inline-flex gap-1 rounded-full border border-line bg-page p-1">
              <button
                type="button"
                onClick={() => setView("closet")}
                className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold ${
                  view === "closet" ? "bg-brand text-white" : "text-muted"
                }`}
              >
                <LayoutGrid size={15} /> Closet
              </button>
              <button
                type="button"
                onClick={() => setView("list")}
                className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold ${
                  view === "list" ? "bg-brand text-white" : "text-muted"
                }`}
              >
                <List size={15} /> List
              </button>
            </div>
          </div>

          <div className="mb-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setFilters({ ...filters, type: "" })}
              className={chipClass(filters.type === "")}
            >
              All
            </button>
            {types.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setFilters({ ...filters, type })}
                className={chipClass(filters.type === type)}
              >
                {type}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <input
              name="search"
              value={filters.search}
              onChange={handleFilter}
              placeholder="Search clothing name..."
              className={inputClass}
            />
            <input
              name="color"
              value={filters.color}
              onChange={handleFilter}
              placeholder="Filter by color..."
              className={inputClass}
            />
            <select
              name="status"
              value={filters.status}
              onChange={handleFilter}
              className={inputClass}
            >
              <option value="">All Statuses</option>
              <option value="clean">Clean</option>
              <option value="worn">Currently Worn</option>
              <option value="laundry">In Laundry</option>
            </select>
          </div>
        </section>

        {/* CLOSET VIEW */}
        {view === "closet" && (
          <section>
            {loading ? (
              <p className="p-8 text-center text-muted">Opening your closet...</p>
            ) : items.length === 0 ? (
              <div className="rounded-3xl border border-line bg-card/80 p-10 text-center">
                <Shirt size={38} className="mx-auto mb-3 text-muted" />
                <p className="font-semibold text-ink">Your closet is empty.</p>
                <p className="mt-1 text-sm text-muted">
                  Add a clothing item, or adjust your filters.
                </p>
                <button
                  type="button"
                  onClick={openAdd}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white hover:bg-brand-hover"
                >
                  <Plus size={16} /> Add Clothing
                </button>
              </div>
            ) : (
              <>
                {/* RAIL */}
                <div className="relative rounded-3xl border border-line/70 bg-card/60 shadow-lg shadow-brand/5">
                  <button
                    type="button"
                    onClick={() => scrollRail(-1)}
                    aria-label="Scroll closet left"
                    className="absolute left-2 top-1/2 z-20 -translate-y-1/2 rounded-full border border-line bg-card p-2 text-ink shadow-md hover:bg-brand-soft"
                  >
                    <ChevronLeft size={20} />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollRail(1)}
                    aria-label="Scroll closet right"
                    className="absolute right-2 top-1/2 z-20 -translate-y-1/2 rounded-full border border-line bg-card p-2 text-ink shadow-md hover:bg-brand-soft"
                  >
                    <ChevronRight size={20} />
                  </button>

                  <div
                    ref={railRef}
                    tabIndex={0}
                    onKeyDown={handleRailKey}
                    aria-label="Closet rail. Use the left and right arrow keys to browse."
                    className="snap-x overflow-x-auto px-14 pb-6 pt-5 focus:outline-none"
                  >
                    <div className="relative flex min-w-max gap-6 px-2 pt-5">
                      {/* ROD */}
                      <div className="pointer-events-none absolute left-0 right-0 top-[46px] h-2 rounded-full bg-gradient-to-b from-line to-muted/60 shadow" />

                      {items.map((item) => {
                        const isSelected = item.id === selectedId;
                        const dot = (STATUS[item.status] || {}).dot || "bg-muted";

                        return (
                          <button
                            key={item.id}
                            type="button"
                            ref={(node) => {
                              itemRefs.current[item.id] = node;
                            }}
                            onClick={() => selectItem(item.id)}
                            aria-label={`${item.name}, ${item.type}`}
                            aria-pressed={isSelected}
                            className="group w-36 shrink-0 snap-center"
                          >
                            <div
                              className={`flex origin-top flex-col items-center transition-transform duration-300 ${
                                isSelected
                                  ? "-translate-y-1"
                                  : "group-hover:rotate-2"
                              }`}
                            >
                              <Hanger />
                              <div
                                className={`relative -mt-1 h-44 w-32 overflow-hidden rounded-xl border bg-card shadow-md transition ${
                                  isSelected
                                    ? "scale-105 border-accent ring-2 ring-accent"
                                    : "border-line"
                                }`}
                              >
                                <ItemPhoto item={item} />
                                <span
                                  className={`absolute right-2 top-2 h-3.5 w-3.5 rounded-full border-2 border-card ${dot}`}
                                  title={(STATUS[item.status] || {}).label}
                                />
                              </div>
                            </div>
                            <p className="mt-3 truncate text-sm font-semibold text-ink">
                              {item.name}
                            </p>
                            <p className="text-xs text-muted">{item.type}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* DETAILS */}
                {selected ? (
                  <div className="mt-6 flex flex-wrap gap-6 rounded-3xl border border-line/70 bg-card/80 p-5 shadow-lg shadow-brand/5">
                    <div className="aspect-[3/4] w-40 shrink-0 overflow-hidden rounded-2xl border border-line">
                      <ItemPhoto item={selected} iconSize={56} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
                            {selected.type}
                          </p>
                          <h3 className="truncate text-2xl font-bold text-ink">
                            {selected.name}
                          </h3>
                        </div>
                        <StatusBadge status={selected.status} />
                      </div>

                      <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <dt className="text-muted">Color</dt>
                          <dd className="mt-1 flex items-center gap-2 font-medium text-ink">
                            {colorSwatch(selected.color) && (
                              <span
                                className="h-4 w-4 rounded-full border border-line"
                                style={{ background: colorSwatch(selected.color) }}
                              />
                            )}
                            {selected.color}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-muted">Style</dt>
                          <dd className="mt-1 font-medium text-ink">
                            {selected.style || "—"}
                          </dd>
                        </div>
                      </dl>

                      <div className="mt-5 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(selected)}
                          className="flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-hover"
                        >
                          <Pencil size={16} /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(selected)}
                          className="flex items-center gap-2 rounded-xl border border-line bg-card px-4 py-2.5 text-sm font-semibold text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 size={16} /> Delete
                        </button>
                      </div>

                      <div className="mt-5 flex items-center gap-3 border-t border-line pt-4">
                        <button
                          type="button"
                          onClick={() => moveSelection(-1)}
                          disabled={selectedIndex <= 0}
                          className="flex items-center gap-1 rounded-xl border border-line bg-page px-3 py-2 text-sm font-semibold text-ink hover:bg-brand-soft disabled:opacity-40"
                        >
                          <ChevronLeft size={16} /> Previous
                        </button>
                        <span className="text-sm text-muted">
                          {selectedIndex + 1} of {items.length}
                        </span>
                        <button
                          type="button"
                          onClick={() => moveSelection(1)}
                          disabled={selectedIndex >= items.length - 1}
                          className="flex items-center gap-1 rounded-xl border border-line bg-page px-3 py-2 text-sm font-semibold text-ink hover:bg-brand-soft disabled:opacity-40"
                        >
                          Next <ChevronRight size={16} />
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="mt-4 text-center text-sm text-muted">
                    Tap a hanger to see the details. Slide the rail or use the
                    arrows to browse your closet.
                  </p>
                )}
              </>
            )}
          </section>
        )}

        {/* LIST VIEW */}
        {view === "list" && (
          <section className="overflow-hidden rounded-2xl border border-line/70 bg-card/80 shadow-lg shadow-brand/5 backdrop-blur-xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-6 py-5">
              <div>
                <h2 className="text-xl font-bold text-ink">Clothing Collection</h2>
                <p className="mt-1 text-sm text-muted">
                  Manage and update your wardrobe items.
                </p>
              </div>

              <span className="rounded-full bg-brand-soft px-4 py-2 text-sm font-semibold text-accent">
                {items.length} items
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[750px] text-left">
                <thead className="bg-brand-soft text-head">
                  <tr>
                    <th className="px-6 py-4 text-sm font-bold">Item</th>
                    <th className="px-6 py-4 text-sm font-bold">Type</th>
                    <th className="px-6 py-4 text-sm font-bold">Color</th>
                    <th className="px-6 py-4 text-sm font-bold">Style</th>
                    <th className="px-6 py-4 text-sm font-bold">Status</th>
                    <th className="px-6 py-4 text-sm font-bold">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-line">
                  {loading && (
                    <tr>
                      <td colSpan="6" className="px-6 py-10 text-center text-muted">
                        Loading wardrobe...
                      </td>
                    </tr>
                  )}

                  {!loading && items.length === 0 && (
                    <tr>
                      <td colSpan="6" className="px-6 py-12 text-center">
                        <Shirt size={36} className="mx-auto mb-3 text-muted" />
                        <p className="font-semibold text-ink">
                          No clothing items found.
                        </p>
                        <p className="mt-1 text-sm text-muted">
                          Add your first clothing item or adjust your filters.
                        </p>
                      </td>
                    </tr>
                  )}

                  {!loading &&
                    items.map((item) => (
                      <tr
                        key={item.id}
                        className="bg-card transition-colors hover:bg-brand-soft/40"
                      >
                        <td className="px-6 py-3">
                          <div className="flex items-center gap-3">
                            <div className="h-12 w-10 shrink-0 overflow-hidden rounded-lg border border-line">
                              <ItemPhoto item={item} iconSize={18} />
                            </div>
                            <span className="font-semibold text-ink">{item.name}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-ink">{item.type}</td>
                        <td className="px-6 py-4 text-ink">{item.color}</td>
                        <td className="px-6 py-4 text-muted">{item.style || "—"}</td>
                        <td className="px-6 py-4">
                          <StatusBadge status={item.status} />
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openEdit(item)}
                              title="Edit item"
                              className="rounded-lg border border-line bg-brand-soft p-2 text-accent transition hover:bg-brand hover:text-white"
                            >
                              <Pencil size={16} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(item)}
                              title="Delete item"
                              className="rounded-lg border border-line bg-card p-2 text-rose-600 transition hover:border-rose-300 hover:bg-rose-50"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>

            <div className="border-t border-line bg-brand-soft/30 px-6 py-3">
              <p className="text-xs text-muted">
                Keep your clothing statuses updated to plan your outfits better.
              </p>
            </div>
          </section>
        )}
      </div>

      {/* ADD / EDIT MODAL */}
      {formOpen && (
        <div className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-black/40 p-4">
          <form
            onSubmit={handleSubmit}
            className="relative my-6 w-full max-w-2xl rounded-3xl bg-card p-6 shadow-2xl"
          >
            <button
              type="button"
              onClick={closeForm}
              aria-label="Close"
              className="absolute right-4 top-4 rounded-full border border-line p-2 text-ink hover:bg-brand-soft"
            >
              <X size={18} />
            </button>

            <div className="mb-5 flex items-center gap-3">
              <div className="rounded-xl bg-brand-soft p-3 text-accent">
                {editing ? <Pencil size={22} /> : <Plus size={22} />}
              </div>
              <div>
                <h2 className="text-xl font-bold text-ink">
                  {editing ? "Edit Clothing Item" : "Add Clothing Item"}
                </h2>
                <p className="text-sm text-muted">
                  {editing
                    ? "Update the details, photo, or laundry status."
                    : "Add a new piece to your closet."}
                </p>
              </div>
            </div>

            {formError && (
              <p className="mb-4 rounded-lg bg-red-100 p-3 text-sm text-red-700">
                {formError}
              </p>
            )}

            <div className="grid gap-6 md:grid-cols-[220px_1fr]">
              <PhotoPicker
                file={photoFile}
                existingUrl={editing ? editing.image_url : null}
                removed={removePhoto}
                onFile={(file) => {
                  setPhotoFile(file);
                  setRemovePhoto(false);
                }}
                onRemove={() => {
                  setPhotoFile(null);
                  setRemovePhoto(true);
                }}
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-2 block text-sm font-medium text-ink">
                    Clothing Name *
                  </label>
                  <input
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="e.g. White Polo"
                    maxLength={100}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-ink">
                    Type *
                  </label>
                  <select
                    name="type"
                    value={form.type}
                    onChange={handleChange}
                    className={inputClass}
                  >
                    <option value="">Select type</option>
                    {types.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-ink">
                    Color *
                  </label>
                  <input
                    name="color"
                    value={form.color}
                    onChange={handleChange}
                    placeholder="e.g. Black"
                    maxLength={50}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-ink">
                    Style
                  </label>
                  <select
                    name="style"
                    value={form.style}
                    onChange={handleChange}
                    className={inputClass}
                  >
                    <option value="">Select style</option>
                    {styles.map((style) => (
                      <option key={style} value={style}>
                        {style}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-ink">
                    Laundry Status
                  </label>
                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                    className={inputClass}
                  >
                    <option value="clean">Clean</option>
                    <option value="worn">Currently Worn</option>
                    <option value="laundry">In Laundry</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-2 rounded-xl bg-brand px-5 py-3 font-semibold text-white shadow-sm transition hover:bg-brand-hover disabled:opacity-50"
              >
                {editing ? <RefreshCw size={18} /> : <Plus size={18} />}
                {saving ? "Saving..." : editing ? "Update Item" : "Add Item"}
              </button>
              <button
                type="button"
                onClick={closeForm}
                className="flex items-center gap-2 rounded-xl border border-line bg-page px-5 py-3 font-semibold text-ink transition hover:bg-brand-soft"
              >
                <X size={18} />
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}