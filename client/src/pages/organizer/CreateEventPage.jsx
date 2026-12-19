import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  Image as ImageIcon,
  MapPin,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import api from "../../lib/api";
import FloatingPillNav from "../../components/spatial/FloatingPillNav";
import { GlassPanel } from "../../components/spatial/GlassPanel";
import {
  SpatialBadge,
  SpatialButton,
  SpatialInput,
} from "../../components/spatial/SpatialPrimitives";

const CATEGORIES = [
  "Tech",
  "Music",
  "Workshop",
  "Conference",
  "Sports",
  "Comedy",
  "Other",
];

const emptyTier = () => ({
  name: "",
  description: "",
  price: 499,
  totalQuantity: 50,
  maxPerOrder: 5,
});

export default function CreateEventPage() {
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Tech");
  const [bannerUrl, setBannerUrl] = useState("");
  const [venueName, setVenueName] = useState("");
  const [venueAddress, setVenueAddress] = useState("");
  const [venueCity, setVenueCity] = useState("Kolkata");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [status, setStatus] = useState("PUBLISHED");
  const [tiers, setTiers] = useState([
    {
      name: "Early Bird Pass",
      description: "General access with welcome kit",
      price: 499,
      totalQuantity: 100,
      maxPerOrder: 5,
    },
  ]);

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const updateTier = (index, field, value) => {
    setTiers((prev) =>
      prev.map((tier, i) => (i === index ? { ...tier, [field]: value } : tier))
    );
  };

  const addTier = () => setTiers((prev) => [...prev, emptyTier()]);

  const removeTier = (index) => {
    if (tiers.length <= 1) return;
    setTiers((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const payload = {
        title,
        description,
        category,
        bannerUrl: bannerUrl.trim(),
        venue: {
          name: venueName,
          address: venueAddress,
          city: venueCity,
        },
        startDate: new Date(startDate).toISOString(),
        endDate: new Date(endDate).toISOString(),
        status,
        tiers: tiers.map((t) => ({
          name: t.name,
          description: t.description,
          price: Number(t.price),
          totalQuantity: Number(t.totalQuantity),
          maxPerOrder: Number(t.maxPerOrder),
        })),
      };

      await api.post("/events", payload);
      navigate("/organizer/studio");
    } catch (err) {
      setError(
        err.response?.data?.details?.[0]?.message ||
          err.response?.data?.message ||
          "Could not create event"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pb-24">
      <FloatingPillNav />

      <main className="mx-auto mt-8 max-w-4xl space-y-6 px-4">
        <Link
          to="/organizer/studio"
          className="inline-flex items-center gap-2 text-xs font-medium text-slate-300 transition hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Organizer Studio
        </Link>

        <GlassPanel level="elevated" className="p-7 md:p-8">
          <SpatialBadge tone="indigo">
            <Sparkles className="h-3.5 w-3.5" />
            Organizer Studio
          </SpatialBadge>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-white md:text-3xl">
            Publish a New Event
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Configure venue details, schedule, and inventory-backed ticket tiers.
          </p>

          {error && (
            <div className="mt-5 flex items-center gap-2 rounded-2xl border border-rose-400/30 bg-rose-500/15 px-4 py-3 text-xs text-rose-200">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-7">
            {/* Core Info */}
            <div className="space-y-4">
              <SpatialInput
                label="Event Title"
                placeholder="Kolkata AI & Systems Summit 2027"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium tracking-wide text-slate-300">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-2xl border border-white/[0.12] bg-slate-900/90 px-4 py-2.5 text-sm text-slate-100 outline-none focus:border-indigo-400/60"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium tracking-wide text-slate-300">
                    Visibility
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full rounded-2xl border border-white/[0.12] bg-slate-900/90 px-4 py-2.5 text-sm text-slate-100 outline-none focus:border-indigo-400/60"
                  >
                    <option value="PUBLISHED">Published (Visible on Explore)</option>
                    <option value="DRAFT">Draft (Private)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium tracking-wide text-slate-300">
                  Description
                </label>
                <textarea
                  rows={4}
                  placeholder="Share the agenda, speakers, perks, and check-in guidelines..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                  className="w-full rounded-2xl border border-white/[0.12] bg-white/[0.05] px-4 py-3 text-sm text-slate-100 placeholder-slate-500 backdrop-blur-xl outline-none transition focus:border-indigo-400/60 focus:bg-white/[0.08]"
                />
              </div>

              <SpatialInput
                label="Banner Image URL (Optional)"
                icon={ImageIcon}
                type="url"
                placeholder="https://images.unsplash.com/..."
                value={bannerUrl}
                onChange={(e) => setBannerUrl(e.target.value)}
              />
            </div>

            {/* Venue & Schedule */}
            <div className="space-y-4 border-t border-white/10 pt-6">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
                <MapPin className="h-4 w-4 text-cyan-300" />
                Venue &amp; Schedule
              </h2>

              <div className="grid gap-4 sm:grid-cols-2">
                <SpatialInput
                  label="Venue Name"
                  placeholder="Salt Lake Auditorium"
                  value={venueName}
                  onChange={(e) => setVenueName(e.target.value)}
                  required
                />
                <SpatialInput
                  label="City"
                  placeholder="Kolkata"
                  value={venueCity}
                  onChange={(e) => setVenueCity(e.target.value)}
                  required
                />
              </div>

              <SpatialInput
                label="Full Address"
                placeholder="Sector V, Bidhannagar, Kolkata 700091"
                value={venueAddress}
                onChange={(e) => setVenueAddress(e.target.value)}
                required
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <SpatialInput
                  label="Start Date & Time"
                  icon={Calendar}
                  type="datetime-local"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  required
                />
                <SpatialInput
                  label="End Date & Time"
                  icon={Calendar}
                  type="datetime-local"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* Ticket Tiers */}
            <div className="space-y-4 border-t border-white/10 pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-white">
                    Ticket Tiers
                  </h2>
                  <p className="text-xs text-slate-400">
                    Define pricing (₹ INR) and atomic inventory caps per tier.
                  </p>
                </div>
                <SpatialButton
                  type="button"
                  variant="glass"
                  size="sm"
                  onClick={addTier}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Tier
                </SpatialButton>
              </div>

              <div className="space-y-4">
                {tiers.map((tier, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border border-white/12 bg-white/[0.04] p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <SpatialBadge tone="neutral">Tier #{idx + 1}</SpatialBadge>
                      {tiers.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeTier(idx)}
                          className="inline-flex cursor-pointer items-center gap-1 text-xs text-rose-300 hover:text-rose-200"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      )}
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <SpatialInput
                        label="Tier Name"
                        placeholder="VIP All-Access"
                        value={tier.name}
                        onChange={(e) => updateTier(idx, "name", e.target.value)}
                        required
                      />
                      <SpatialInput
                        label="Short Perk / Description"
                        placeholder="Front-row seating + lounge access"
                        value={tier.description}
                        onChange={(e) =>
                          updateTier(idx, "description", e.target.value)
                        }
                      />
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3">
                      <SpatialInput
                        label="Price (₹ INR, 0 = Free)"
                        type="number"
                        min="0"
                        value={tier.price}
                        onChange={(e) => updateTier(idx, "price", e.target.value)}
                        required
                      />
                      <SpatialInput
                        label="Total Seats"
                        type="number"
                        min="1"
                        value={tier.totalQuantity}
                        onChange={(e) =>
                          updateTier(idx, "totalQuantity", e.target.value)
                        }
                        required
                      />
                      <SpatialInput
                        label="Max / Order"
                        type="number"
                        min="1"
                        max="20"
                        value={tier.maxPerOrder}
                        onChange={(e) =>
                          updateTier(idx, "maxPerOrder", e.target.value)
                        }
                        required
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-white/10 pt-5">
              <Link to="/organizer/studio">
                <SpatialButton type="button" variant="glass">
                  Cancel
                </SpatialButton>
              </Link>
              <SpatialButton type="submit" variant="accent" disabled={submitting}>
                {submitting ? "Publishing..." : "Save & Launch Event"}
              </SpatialButton>
            </div>
          </form>
        </GlassPanel>
      </main>
    </div>
  );
}