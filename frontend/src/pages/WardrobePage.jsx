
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

/* PHOTO HELPERS */
async function resizeImage(file, maxSize = 1000) {
  try {
    const bitmap = await createImageBitmap(file);

    const scale = Math.min(
      1,
      maxSize / Math.max(bitmap.width, bitmap.height)
    );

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

    return blob
      ? new File([blob], "photo.jpg", { type: "image/jpeg" })
      : file;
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
      .getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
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

    const scale = Math.min(
      1,
      1000 / Math.max(video.videoWidth, video.videoHeight)
    );

    const canvas = document.createElement("canvas");
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);

    canvas.getContext("2d").drawImage(
      video,
      0,
      0,
      canvas.width,
      canvas.height
    );

    canvas.toBlob(
      (blob) => {
        if (blob) {
          onCapture(
            new File([blob], "photo.jpg", { type: "image/jpeg" })
          );
        }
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
          <p className="rounded-lg bg-red-100 p-3 text-sm text-red-700">
            {error}
          </p>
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

  const shown =
    preview || (!removed && existingUrl ? imageUrl(existingUrl) : null);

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
    if (
      navigator.mediaDevices &&
      navigator.mediaDevices.getUserMedia
    ) {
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
          <img
            src={shown}
            alt="Clothing preview"
            className="h-full w-full object-cover"
          />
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
        <button
          type="button"
          onClick={takePhoto}
          className={buttonClass}
        >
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

/* PAGE */
export default function WardrobePage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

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

  function scrollToItem(id) {
    const node = itemRefs.current[id];

    if (node) {
      node.scrollIntoView({
        behavior: "smooth",
        inline: "center",
        block: "nearest",
      });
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
      index = Math.min(
        Math.max(selectedIndex + direction, 0),
        items.length - 1
      );
    }

    selectItem(items[index].id);
  }

  function scrollRail(direction) {
    const rail = railRef.current;

    if (rail) {
      rail.scrollBy({
        left: direction * rail.clientWidth * 0.8,
        behavior: "smooth",
      });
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

  function handleFilter(e) {
    setFilters({ ...filters, [e.target.name]: e.target.value });
  }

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

    if (photoFile) {
      data.append("image", photoFile);
    } else if (removePhoto) {
      data.append("remove_image", "true");
    }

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
      setFormError(
        error.response?.data?.message || "Something went wrong."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item) {
    if (!window.confirm(`Delete "${item.name}"?`)) return;

    try {
      await deleteItem(item.id);

      if (selectedId === item.id) {
        setSelectedId(null);
      }

      fetchItems();
    } catch (error) {
      console.error(error);
      alert("Unable to delete item.");
    }
  }

  const inputClass =
    "w-full rounded-xl border border-line bg-page px-4 py-3 text-ink outline-none transition focus:border-accent focus:ring-2 focus:ring-brand/20";

  return (
    <div className="flex min-h-screen flex-col">
      <main className="relative mx-auto w-full max-w-7xl flex-1 overflow-hidden px-5 pb-16 pt-10 md:px-8">
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-80 w-80 rounded-full bg-[#8f1838]/20 blur-3xl" />

        <div className="relative space-y-8">
          {/* PAGE TITLE */}
          <section className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight text-white md:text-4xl">
                Fashion Vault
              </h1>
            </div>

            <button
              type="button"
              onClick={openAdd}
              className="flex items-center gap-2 rounded-full border border-[#c98298]/60 bg-[#4b101e]/80 px-5 py-2.5 text-xs font-semibold text-white shadow-lg shadow-black/20 transition hover:border-[#e5a0b3] hover:bg-[#70172d]"
            >
              <Plus size={15} />
              Add Clothing
            </button>
          </section>

          {/* HANGING WARDROBE RAIL */}
          <section className="relative">
            {loading ? (
              <p className="py-12 text-center text-sm text-[#c3a5ad]">
                Opening your fashion vault...
              </p>
            ) : items.length === 0 ? (
              <div className="rounded-2xl border border-[#713044]/60 bg-[#26070e]/65 px-6 py-10 text-center">
                <Shirt size={34} className="mx-auto mb-3 text-[#d98ca5]" />

                <p className="font-semibold text-white">
                  Your fashion vault is empty.
                </p>

                <p className="mt-1 text-sm text-[#c3a5ad]">
                  Add your first clothing piece to start building your collection.
                </p>

                <button
                  type="button"
                  onClick={openAdd}
                  className="mt-4 rounded-full bg-[#8f1838] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#ad244a]"
                >
                  Add your first piece
                </button>
              </div>
            ) : (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => scrollRail(-1)}
                  aria-label="Scroll wardrobe left"
                  className="absolute -left-1 top-[46%] z-20 -translate-y-1/2 rounded-full p-1 text-[#d7aab7] transition hover:text-white"
                >
                  <ChevronLeft size={19} />
                </button>

                <button
                  type="button"
                  onClick={() => scrollRail(1)}
                  aria-label="Scroll wardrobe right"
                  className="absolute -right-1 top-[46%] z-20 -translate-y-1/2 rounded-full p-1 text-[#d7aab7] transition hover:text-white"
                >
                  <ChevronRight size={19} />
                </button>

                <div
                  ref={railRef}
                  tabIndex={0}
                  onKeyDown={handleRailKey}
                  aria-label="Fashion vault rail. Use left and right arrow keys to browse."
                  className="snap-x overflow-x-auto px-7 pb-3 pt-1 [scrollbar-width:thin] [scrollbar-color:#713044_transparent] focus:outline-none"
                >
                  <div className="relative flex min-w-max items-start justify-start gap-5 px-2 pt-1 sm:gap-7">
                    <div className="pointer-events-none absolute left-2 right-2 top-[47px] h-px bg-gradient-to-r from-transparent via-[#b77a8a] to-transparent opacity-80" />

                    {items.map((item) => {
                      const isSelected = item.id === selectedId;
                      const dot =
                        (STATUS[item.status] || {}).dot || "bg-muted";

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
                          className="group w-[88px] shrink-0 snap-center text-center sm:w-[94px]"
                        >
                          <div className="relative z-10 flex h-[108px] flex-col items-center">
                            <Hanger />

                            <div
                              className={`relative -mt-2 h-[78px] w-[68px] overflow-hidden rounded-md border bg-[#2a0a12] shadow-[0_7px_18px_rgba(0,0,0,0.3)] transition duration-200 sm:h-[82px] sm:w-[72px] ${
                                isSelected
                                  ? "border-[#f0b4c4] ring-2 ring-[#d98ca5]/60"
                                  : "border-[#784050]/70 group-hover:-translate-y-1 group-hover:border-[#d98ca5]"
                              }`}
                            >
                              <ItemPhoto item={item} iconSize={24} />

                              <span
                                className={`absolute right-1 top-1 h-2 w-2 rounded-full border border-[#26070e] ${dot}`}
                                title={(STATUS[item.status] || {}).label}
                              />
                            </div>
                          </div>

                          <p className="mt-1 truncate text-[10px] font-semibold text-[#f6e8ed]">
                            {item.name}
                          </p>

                          <p className="truncate text-[9px] text-[#c3a5ad]">
                            {item.type}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* WARDROBE LIST */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-2xl font-extrabold tracking-tight text-white md:text-3xl">
                  Wardrobe List
                </h2>

                <p className="mt-1 text-xs text-[#c3a5ad]">
                  Your clothing pieces, all in one place.
                </p>
              </div>

              <span className="text-xs text-[#c3a5ad]">
                {items.length} {items.length === 1 ? "piece" : "pieces"}
              </span>
            </div>

            {/* SEARCH AND FILTERS */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(180px,1fr)_auto_auto_auto]">
              <div className="relative">
                <Search
                  size={14}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#c3a5ad]"
                />

                <input
                  name="search"
                  value={filters.search}
                  onChange={handleFilter}
                  placeholder="Search"
                  className="w-full rounded-full border border-[#754052]/70 bg-[#21060c]/80 py-2 pl-9 pr-4 text-[11px] text-white outline-none transition placeholder:text-[#a98993] focus:border-[#d98ca5] focus:ring-1 focus:ring-[#d98ca5]/30"
                />
              </div>

              <select
                name="type"
                value={filters.type}
                onChange={handleFilter}
                aria-label="Filter by category"
                className="rounded-full border border-[#754052]/70 bg-[#21060c]/80 px-3 py-2 text-[11px] text-[#f4e5ea] outline-none focus:border-[#d98ca5]"
              >
                <option value="">Category</option>
                {types.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>

              <input
                name="color"
                value={filters.color}
                onChange={handleFilter}
                placeholder="Color / Tone"
                aria-label="Filter by color or tone"
                className="min-w-0 rounded-full border border-[#754052]/70 bg-[#21060c]/80 px-3 py-2 text-[11px] text-white outline-none placeholder:text-[#c3a5ad] focus:border-[#d98ca5]"
              />

              <select
                name="status"
                value={filters.status}
                onChange={handleFilter}
                aria-label="Filter by status"
                className="rounded-full border border-[#754052]/70 bg-[#21060c]/80 px-3 py-2 text-[11px] text-[#f4e5ea] outline-none focus:border-[#d98ca5]"
              >
                <option value="">Status</option>
                <option value="clean">Clean & Ready</option>
                <option value="worn">Currently Worn</option>
                <option value="laundry">In Laundry</option>
              </select>
            </div>

            {/* COMPACT TABLE */}
            <div className="overflow-hidden rounded-2xl border border-[#713044]/65 bg-[#24070E]/[0.68] shadow-[inset_0_3px_14px_rgba(0,0,0,0.65),inset_0_-2px_12px_rgba(82,16,20,0.25),0_14px_35px_rgba(0,0,0,0.25)] backdrop-blur-xl">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[690px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#713044]/60 bg-[#521014]/50 text-[9px] uppercase tracking-[0.12em] text-[#e3c4cd]">
                      <th className="px-5 py-3 font-semibold">Piece</th>
                      <th className="px-3 py-3 font-semibold">Category</th>
                      <th className="px-3 py-3 font-semibold">Color / Tone</th>
                      <th className="px-3 py-3 font-semibold">Status</th>
                      <th className="px-3 py-3 text-center font-semibold">Wear Count</th>
                      <th className="px-4 py-3 text-center font-semibold">Actions</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#713044]/35">
                    {loading && (
                      <tr>
                        <td colSpan="6" className="px-5 py-10 text-center text-xs text-[#c3a5ad]">
                          Loading wardrobe...
                        </td>
                      </tr>
                    )}

                    {!loading && items.length === 0 && (
                      <tr>
                        <td colSpan="6" className="px-5 py-12 text-center">
                          <Shirt size={30} className="mx-auto mb-2 text-[#d98ca5]" />
                          <p className="text-sm font-semibold text-white">No pieces found.</p>
                          <p className="mt-1 text-xs text-[#c3a5ad]">
                            Try another search or add a clothing item.
                          </p>
                        </td>
                      </tr>
                    )}

                    {!loading && items.map((item) => (
                      <tr
                        key={item.id}
                        className={`transition-colors hover:bg-[#521014]/35 ${
                          selectedId === item.id ? "bg-[#521014]/40" : ""
                        }`}
                      >
                        <td className="px-5 py-2.5">
                          <div className="flex items-center gap-3">
                            <div className="h-9 w-8 shrink-0 overflow-hidden rounded-md border border-[#754052]/60 bg-[#2a0a12]">
                              <ItemPhoto item={item} iconSize={16} />
                            </div>
                            <span className="max-w-[170px] truncate text-[11px] font-semibold text-[#f8edf0]">
                              {item.name}
                            </span>
                          </div>
                        </td>

                        <td className="px-3 py-2.5 text-[10px] text-[#ead8de]">
                          {item.type}
                        </td>

                        <td className="px-3 py-2.5 text-[10px] text-[#ead8de]">
                          <span className="flex items-center gap-2">
                            {colorSwatch(item.color) && (
                              <span
                                className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/20"
                                style={{ background: colorSwatch(item.color) }}
                              />
                            )}
                            {item.color}
                          </span>
                        </td>

                        <td className="px-3 py-2.5">
                          <StatusBadge status={item.status} />
                        </td>

                        <td className="px-3 py-2.5 text-center text-[10px] text-[#ead8de]">
                          {item.wear_count ??
                            item.wearCount ??
                            item.times_worn ??
                            "—"}
                        </td>

                        <td className="px-4 py-2.5">
                          <div className="flex items-center justify-center gap-3 text-[10px]">
                            <button
                              type="button"
                              onClick={() => selectItem(item.id)}
                              className="text-[#e8b3c2] transition hover:text-white hover:underline"
                            >
                              View
                            </button>

                            <button
                              type="button"
                              onClick={() => openEdit(item)}
                              className="text-[#e8b3c2] transition hover:text-white hover:underline"
                            >
                              Edit
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDelete(item)}
                              className="text-[#d78b9e] transition hover:text-white hover:underline"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* SELECTED PIECE DETAILS */}
            {selected && (
              <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-[#713044]/60 bg-[#26070e]/80 p-4 shadow-lg">
                <div className="h-20 w-16 shrink-0 overflow-hidden rounded-lg border border-[#754052]/60">
                  <ItemPhoto item={selected} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-[#d98ca5]">
                    {selected.type}
                  </p>

                  <h3 className="truncate text-lg font-bold text-white">
                    {selected.name}
                  </h3>

                  <p className="text-xs text-[#c3a5ad]">
                    {selected.color} · {selected.style || "No style specified"}
                  </p>
                </div>

                <StatusBadge status={selected.status} />

                <button
                  type="button"
                  onClick={() => openEdit(selected)}
                  className="rounded-full border border-[#9a5267]/70 px-4 py-2 text-xs font-semibold text-[#f4dce3] transition hover:bg-[#4a1221]"
                >
                  Edit piece
                </button>
              </div>
            )}
          </section>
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

                  {saving
                    ? "Saving..."
                    : editing
                      ? "Update Item"
                      : "Add Item"}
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
    </div>
  );
}
