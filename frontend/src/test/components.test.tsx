import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { EventCard } from "../components/EventCard";
import { BookingTimeline } from "../components/BookingTimeline";
import { BookingRow } from "../pages/MyBookings";
import { validateEventForm } from "../pages/EventForm";
import { makeBooking, makeEvent } from "./fixtures";

const renderCard = (event = makeEvent(), onBook = vi.fn()) => {
  render(<MemoryRouter><EventCard event={event} onBook={onBook} /></MemoryRouter>);
  return onBook;
};

describe("EventCard Book button", () => {
  it("is enabled for an open event and calls onBook", async () => {
    const onBook = renderCard();
    const button = screen.getByRole("button", { name: /book tickets for neon nights/i });
    expect(button).toBeEnabled();
    await userEvent.click(button);
    expect(onBook).toHaveBeenCalledTimes(1);
  });
  it("is disabled when sold out", () => {
    renderCard(makeEvent({ seats_available: 0 }));
    expect(screen.getByRole("button", { name: /sold out/i })).toBeDisabled();
  });
  it("is disabled when the event has started", () => {
    renderCard(makeEvent({ has_started: true }));
    expect(screen.getByRole("button", { name: /started/i })).toBeDisabled();
  });
});

describe("BookingRow Cancel button", () => {
  const renderRow = (booking = makeBooking()) =>
    render(<MemoryRouter><ul><BookingRow booking={booking} onCancel={vi.fn()} /></ul></MemoryRouter>);

  it("shows Cancel for a confirmed upcoming booking", () => {
    renderRow();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
  });
  it("hides Cancel for cancelled bookings", () => {
    renderRow(makeBooking({ status: "cancelled" }));
    expect(screen.queryByRole("button", { name: "Cancel" })).not.toBeInTheDocument();
    expect(screen.getByText("Cancelled")).toBeInTheDocument();
  });
  it("hides Cancel once the event has started", () => {
    renderRow(makeBooking({}, -2));
    expect(screen.queryByRole("button", { name: "Cancel" })).not.toBeInTheDocument();
  });
});

describe("BookingTimeline", () => {
  it("shows the cancellation step only for cancelled bookings", () => {
    const { rerender } = render(<BookingTimeline booking={makeBooking()} />);
    expect(screen.getByText("Booking confirmed")).toBeInTheDocument();
    expect(screen.queryByText(/cancelled, seats released/i)).not.toBeInTheDocument();
    rerender(<BookingTimeline booking={makeBooking({ status: "cancelled", cancelled_at: new Date().toISOString() })} />);
    expect(screen.getByText(/cancelled, seats released/i)).toBeInTheDocument();
  });
});

describe("validateEventForm", () => {
  const valid = { code: "EVT-1", name: "Show", venue: "Hall", category: "concert" as const,
    startsAt: "2099-01-01T10:00", price: "100", seats: "50", description: "" };
  it("accepts a valid form", () => expect(validateEventForm(valid)).toEqual({}));
  it("flags every bad field", () => {
    const errors = validateEventForm({ ...valid, code: "a b", name: "", venue: "", startsAt: "2000-01-01T10:00", price: "-1", seats: "2.5" });
    expect(Object.keys(errors).sort()).toEqual(["code", "name", "price", "seats", "startsAt", "venue"]);
  });
});
