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
import { useTheme } from "../../context/ThemeContext";
import FloatingPillNav from "../../components/spatial/FloatingPillNav";
import { GlassPanel } from "../../components/spatial/GlassPanel";
import {
  PopSticker,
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
  const { isLight } = useTheme();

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

  const selectClass = `w-full rounded-2xl border-[1.5px] px-4 py-3 text-sm font-medium outline-none transition ${
    isLight
      ? "border-[#0F0F0F]/15 bg-[#F8F8F8] text-[#0F0F0F] focus:border-[#5B1FD6] focus:bg-white"
      : "border-white/15 bg-[#22222A] text-white focus:border-[#A3E000]"
  }`;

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

      <main className="mx-auto mt-6 max-w-4xl space-y-6 px-4">
        <Link
          to="/organizer/studio"
          className={`inline-flex items-center gap-2 rounded-full border-[1.5px] px-4 py-1.5 text-xs font-bold uppercase tracking-wide transition ${
            isLight
              ? "border-[#0F0F0F]/15 bg-white text-[#0F0F0F] hover:border-[#0F0F0F]"
              : "border-white/15 bg-[#18181D] text-white hover:border-white/40"
          }`}
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Organizer Studio
        </Link>

        <GlassPanel tone="white" className="p-6 sm:p-9">
          <SpatialBadge tone="purple">
            <Sparkles className="h-3.5 w-3.5" />
            Organizer Studio
          </SpatialBadge>
          <h1 className="mt-3 font-display text-3xl sm:text-5xl uppercase leading-none">
            PUBLISH A{" "}
            <PopSticker tone="lime" rotate="-rotate-1">
              NEW
            </PopSticker>{" "}
            EVENT
          </h1>
          <p
            className={`mt-2.5 text-sm ${
              isLight ? "text-[#525252]" : "text-[#A1A1AA]"
            }`}
          >
            Configure venue details, schedule, and inventory-backed ticket tiers.
          </p>

          {error && (
            <div className="mt-5 flex items-center gap-2 rounded-2xl bg-[#FFEBE3] px-4 py-3 text-xs font-bold text-[#C93600]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-7 space-y-8">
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
                  <label
                    className={`block text-[11px] font-bold uppercase tracking-wider ${
                      isLight ? "text-[#383838]" : "text-[#D4D4D8]"
                    }`}
                  >
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className={selectClass}
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    className={`block text-[11px] font-bold uppercase tracking-wider ${
                      isLight ? "text-[#383838]" : "text-[#D4D4D8]"
                    }`}
                  >
                    Visibility
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className={selectClass}
                  >
                    <option value="PUBLISHED">
                      Published (Visible on Explore)
                    </option>
                    <option value="DRAFT">Draft (Private)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  className={`block text-[11px] font-bold uppercase tracking-wider ${
                    isLight ? "text-[#383838]" : "text-[#D4D4D8]"
                  }`}
                >
                  Description
                </label>
                <textarea
                  rows={4}
                  placeholder="Share the agenda, speakers, perks, and check-in guidelines..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                  className={`w-full rounded-2xl border-[1.5px] px-4 py-3 text-sm font-medium outline-none transition ${
                    isLight
                      ? "border-[#0F0F0F]/15 bg-[#F8F8F8] text-[#0F0F0F] placeholder-[#8A8A8A] focus:border-[#5B1FD6] focus:bg-white"
                      : "border-white/15 bg-[#22222A] text-white placeholder-[#71717A] focus:border-[#A3E000]"
                  }`}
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
            <div
              className={`space-y-4 border-t pt-6 ${
                isLight ? "border-[#0F0F0F]/10" : "border-white/10"
              }`}
            >
              <h2 className="flex items-center gap-2 font-display text-2xl uppercase">
                <MapPin className="h-5 w-5 text-[#F54E0B]" />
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
            <div
              className={`space-y-4 border-t pt-6 ${
                isLight ? "border-[#0F0F0F]/10" : "border-white/10"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl uppercase">
                    Ticket Tiers
                  </h2>
                  <p
                    className={`text-xs ${
                      isLight ? "text-[#6E6E6E]" : "text-[#9CA3AF]"
                    }`}
                  >
                    Define pricing (₹ INR) and atomic inventory caps per tier.
                  </p>
                </div>
                <SpatialButton
                  type="button"
                  variant="lime"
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
                    className={`space-y-3 rounded-2xl border-2 p-5 ${
                      isLight
                        ? "border-[#0F0F0F]/10 bg-[#F4F4F4]"
                        : "border-white/10 bg-[#22222A]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <SpatialBadge tone="purple">Tier #{idx + 1}</SpatialBadge>
                      {tiers.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeTier(idx)}
                          className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-[#F54E0B] hover:underline"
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
                        onChange={(e) =>
                          updateTier(idx, "name", e.target.value)
                        }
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
                        onChange={(e) =>
                          updateTier(idx, "price", e.target.value)
                        }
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

            <div
              className={`flex justify-end gap-3 border-t pt-6 ${
                isLight ? "border-[#0F0F0F]/10" : "border-white/10"
              }`}
            >
              <Link to="/organizer/studio">
                <SpatialButton type="button" variant="glass" size="lg">
                  Cancel
                </SpatialButton>
              </Link>
              <SpatialButton
                type="submit"
                variant="accent"
                size="lg"
                disabled={submitting}
              >
                {submitting ? "Publishing..." : "Save & Launch Event"}
              </SpatialButton>
            </div>
          </form>
        </GlassPanel>
      </main>
    </div>
  );
}
