import { TicketPass } from "../models/TicketPass.js";
import { Booking } from "../models/Booking.js";
import { AppError, asyncHandler } from "../utils/AppError.js";
import { generateQrDataUrl } from "../utils/qrSecurity.js";

const attachQrImages = async (passes) =>
  Promise.all(
    passes.map(async (pass) => ({
      ...pass.toObject(),
      qrDataUrl: await generateQrDataUrl(pass.qrToken),
    }))
  );

export const getMyPasses = asyncHandler(async (req, res) => {
  const passes = await TicketPass.find({ user: req.user._id })
    .populate("event", "title slug venue startDate endDate bannerUrl category")
    .populate("booking", "bookingCode totalAmount promoCode discountAmount paidAt")
    .sort({ createdAt: -1 })
    .limit(100);

  const enriched = await attachQrImages(passes);

  res.status(200).json({
    success: true,
    count: enriched.length,
    data: { passes: enriched },
  });
});

export const getPassesByBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.bookingId).populate(
    "event",
    "title slug venue startDate endDate bannerUrl category organizer"
  );

  if (!booking) throw new AppError("Booking not found", 404);

  const isBuyer = booking.user.toString() === req.user._id.toString();
  const isOrganizer =
    booking.event?.organizer?.toString() === req.user._id.toString();

  if (!isBuyer && !isOrganizer && req.user.role !== "ADMIN") {
    throw new AppError("Not authorized to view passes for this booking", 403);
  }

  const passes = await TicketPass.find({ booking: booking._id })
    .populate("event", "title slug venue startDate endDate bannerUrl category")
    .sort({ seatNumber: 1 });

  const enriched = await attachQrImages(passes);

  res.status(200).json({
    success: true,
    data: { booking, passes: enriched },
  });
});