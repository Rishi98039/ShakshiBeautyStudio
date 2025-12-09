import React, { useEffect, useMemo, useState } from "react";

// SalonBookingApp.jsx
// Single-file React component for a small appointment booking website for
// makeup, hair, style, nail services. Uses Tailwind CSS classes for styling.
// Save as a React component in a project that already has Tailwind configured.

export default function SalonBookingApp() {
    // ----- Sample data -----
    const SERVICES = [
        { id: "makeup", name: "Makeup", price: 1500 },
        { id: "hair", name: "Hair Styling", price: 1200 },
        { id: "nails", name: "Nails", price: 800 },
    ];

    const STYLISTS = [
        { id: "sty1", name: "Anjali (Makeup & Bridal)", specialties: ["makeup"] },
        { id: "sty2", name: "Rohit (Hair Specialist)", specialties: ["hair"] },
        { id: "sty3", name: "Simran (Nails & Styling)", specialties: ["nails", "hair"] },
    ];

    // ----- LocalStorage keys -----
    const STORAGE_KEY = "salon_bookings_v1";

    // ----- State -----
    const [bookings, setBookings] = useState([]);
    const [form, setForm] = useState({
        name: "",
        phone: "",
        email: "",
        serviceId: SERVICES[0].id,
        stylistId: "",
        date: "",
        time: "",
        address: "",
        notes: "",
    });
    const [showConfirm, setShowConfirm] = useState(false);
    const [message, setMessage] = useState(null);

    // ----- Load bookings from localStorage -----
    useEffect(() => {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
            try {
                setBookings(JSON.parse(raw));
            } catch (e) {
                console.error("Failed to parse bookings", e);
            }
        }
    }, []);

    useEffect(() => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
    }, [bookings]);

    // ----- Helpers -----
    const selectedService = useMemo(() => SERVICES.find((s) => s.id === form.serviceId) || SERVICES[0], [form.serviceId]);

    const possibleStylists = useMemo(() => {
        // prefer stylists that list the service in their specialties, otherwise show all
        const filtered = STYLISTS.filter((st) => st.specialties.includes(form.serviceId));
        return filtered.length ? filtered : STYLISTS;
    }, [form.serviceId]);

    // generate simple half-hour time slots (independent of service duration)
    const generateTimeSlots = (dateStr) => {
        if (!dateStr) return [];
        const slots = [];
        const startHour = 10;
        const endHour = 19; // last appointment start
        for (let h = startHour; h <= endHour; h++) {
            for (let m of [0, 30]) {
                const hh = String(h).padStart(2, "0");
                const mm = String(m).padStart(2, "0");
                slots.push(`${hh}:${mm}`);
            }
        }
        return slots;
    };

    // simple conflict check using a default assumed duration (60 minutes)
    const DEFAULT_DURATION_MIN = 60;
    const isConflict = (stylistId, dateStr, timeStr) => {
        if (!dateStr || !timeStr) return false;
        const start = new Date(`${dateStr}T${timeStr}:00`).getTime();
        const end = start + DEFAULT_DURATION_MIN * 60 * 1000;
        return bookings.some((b) => {
            if (b.stylistId !== stylistId) return false;
            const bStart = new Date(`${b.date}T${b.time}:00`).getTime();
            const bEnd = bStart + DEFAULT_DURATION_MIN * 60 * 1000;
            return Math.max(bStart, start) < Math.min(bEnd, end);
        });
    };

    // ----- Form actions -----
    function handleChange(e) {
        const { name, value } = e.target;
        setForm((s) => ({ ...s, [name]: value }));
    }

    function tryOpenConfirm(e) {
        e.preventDefault();
        // basic validation
        if (!form.name.trim()) return setMessage({ type: "error", text: "Please enter your name." });
        if (!/^[6-9]\d{9}$/.test(form.phone)) return setMessage({ type: "error", text: "Please enter a valid 10-digit Indian phone number starting with 6-9." });
        if (!form.date) return setMessage({ type: "error", text: "Please select a date." });
        if (!form.time) return setMessage({ type: "error", text: "Please select a time." });
        if (!form.stylistId) return setMessage({ type: "error", text: "Please choose a stylist." });
        if (!form.address.trim()) return setMessage({ type: "error", text: "Please enter your address." });

        if (isConflict(form.stylistId, form.date, form.time)) {
            return setMessage({ type: "error", text: "Selected slot conflicts with an existing booking for that stylist. Please choose another time or stylist." });
        }

        setMessage(null);
        setShowConfirm(true);
    }

    function confirmBooking() {
        const newBooking = {
            id: `bk_${Date.now()}`,
            ...form,
            serviceName: selectedService.name,
            price: selectedService.price,
            status: "Pending", // admin/artist must approve to mark as Approved
            createdAt: new Date().toISOString(),
        };
        setBookings((b) => [newBooking, ...b]);
        setShowConfirm(false);
        setMessage({ type: "success", text: `Booking submitted for ${newBooking.date} ${newBooking.time}. Booking ID: ${newBooking.id} (Pending approval)` });
        // reset form except contact details
        setForm((s) => ({ ...s, stylistId: "", date: "", time: "", address: "", notes: "" }));
    }

    function cancelBooking(id) {
        if (!confirm("Are you sure you want to cancel this booking?")) return;
        setBookings((b) => b.filter((x) => x.id !== id));
    }

    // Admin quick-approve action (simple client-side demo)
    function approveBooking(id) {
        setBookings((b) => b.map((x) => (x.id === id ? { ...x, status: "Approved" } : x)));
    }
    function rejectBooking(id) {
        setBookings((b) => b.map((x) => (x.id === id ? { ...x, status: "Rejected" } : x)));
    }

    // ----- Derived UI lists -----
    const availableTimeSlots = useMemo(() => generateTimeSlots(form.date).filter((label) => !isConflict(form.stylistId, form.date, label)), [form.date, form.stylistId, bookings]);

    return (
        <div className="min-h-screen bg-gray-50 p-6 flex flex-col items-center">
            <div className="w-full max-w-4xl">
                <header className="mb-6 flex items-center justify-between">
                    <h1 className="text-2xl font-bold">Glow & Go — Appointment Booking</h1>
                    <div className="text-sm text-gray-600">Makeup · Hair · Style · Nails</div>
                </header>

                <main className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <section className="bg-white p-6 rounded-2xl shadow-sm">
                        <h2 className="text-lg font-semibold mb-3">Book an appointment</h2>
                        {message && (
                            <div className={`mb-4 p-3 rounded ${message.type === "error" ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"}`}>
                                {message.text}
                            </div>
                        )}

                        <form onSubmit={tryOpenConfirm} className="space-y-3">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <input name="name" value={form.name} onChange={handleChange} placeholder="Your name" className="input" />
                                <input name="phone" value={form.phone} onChange={handleChange} placeholder="Phone (10 digits)" className="input" />
                            </div>

                            <input name="email" value={form.email} onChange={handleChange} placeholder="Email (optional)" className="input" />

                            <div>
                                <label className="text-sm font-medium">Service</label>
                                <select name="serviceId" value={form.serviceId} onChange={handleChange} className="border p-2 w-full rounded mt-1">
                                    {SERVICES.map((s) => (
                                        <option key={s.id} value={s.id}>{s.name} — ₹{s.price}</option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="text-sm font-medium">Preferred stylist</label>
                                <select name="stylistId" value={form.stylistId} onChange={handleChange} className="w-full mt-1 input">
                                    <option value="">-- Choose stylist (optional) --</option>
                                    {possibleStylists.map((st) => (
                                        <option key={st.id} value={st.id}>
                                            {st.name}
                                        </option>
                                    ))}
                                </select>
                                <div className="text-xs text-gray-500 mt-1">Tip: choose a stylist experienced for selected service to ensure best results.</div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="text-sm font-medium">Date</label>
                                    <input type="date" name="date" value={form.date} onChange={handleChange} className="input mt-1" />
                                </div>
                                <div>
                                    <label className="text-sm font-medium">Time</label>
                                    <select name="time" value={form.time} onChange={handleChange} className="w-full mt-1 input">
                                        <option value="">-- Select time --</option>
                                        {availableTimeSlots.length === 0 && <option value="">No available slots</option>}
                                        {availableTimeSlots.map((t) => (
                                            <option key={t} value={t}>
                                                {t}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <textarea name="notes" value={form.notes} onChange={handleChange} placeholder="Notes / preferences (e.g., allergy, look reference)" className="input h-24" />

                            <input name="address" value={form.address} onChange={handleChange} type="text" placeholder="Address" className="border p-2 w-full rounded mt-2" />
                            <p className="text-sm text-gray-600 mt-2">Note: Appointment will be <strong>Pending</strong> until approved by Admin/Artist.</p>

                            <div className="flex items-center justify-between">
                                <div className="text-sm text-gray-600">Estimated: <strong>₹{selectedService.price}</strong></div>
                                <div>
                                    <button type="submit" className="btn-primary">Request booking</button>
                                </div>
                            </div>
                        </form>
                    </section>

                    <aside className="bg-white p-6 rounded-2xl shadow-sm">
                        <h2 className="text-lg font-semibold mb-3">Your bookings</h2>
                        <div className="space-y-3">
                            {bookings.length === 0 && <div className="text-sm text-gray-500">You have no bookings yet. Submitted bookings (Pending) will appear here.</div>}

                            {bookings.map((b) => (
                                <div key={b.id} className="border p-3 rounded-md">
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <div className="font-medium">{b.serviceName} — {b.date} {b.time}</div>
                                            <div className="text-sm text-gray-600">Stylist: {STYLISTS.find((s) => s.id === b.stylistId)?.name || "--"}</div>
                                            <div className="text-sm text-gray-600">Name: {b.name} · Phone: {b.phone}</div>
                                            <div className="text-sm text-gray-600">Address: {b.address}</div>
                                            <div className="text-xs mt-1">Status: <strong>{b.status}</strong></div>
                                        </div>
                                        <div className="text-right">
                                            <div className="text-sm">₹{b.price}</div>
                                            <div className="text-xs text-gray-500">ID: {b.id}</div>
                                        </div>
                                    </div>
                                    <div className="mt-2 flex gap-2">
                                        <button onClick={() => { navigator.clipboard?.writeText(b.id); alert('Booking ID copied'); }} className="text-xs px-2 py-1 rounded bg-gray-100">Copy ID</button>
                                        <button onClick={() => cancelBooking(b.id)} className="text-xs px-2 py-1 rounded bg-red-50 text-red-600">Cancel</button>
                                        {b.status === "Pending" && (
                                            <>
                                                <button onClick={() => approveBooking(b.id)} className="text-xs px-2 py-1 rounded bg-green-50 text-green-600">Approve</button>
                                                <button onClick={() => rejectBooking(b.id)} className="text-xs px-2 py-1 rounded bg-yellow-50 text-yellow-700">Reject</button>
                                            </>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>

                        <hr className="my-4" />
                        <h3 className="text-sm font-semibold mb-2">Quick admin</h3>
                        <div className="text-xs text-gray-600">Bookings are saved locally in your browser (localStorage). Use this simple interface for demo or to wire up a backend later. Use the Approve/Reject buttons to simulate admin approval.</div>
                        <div className="mt-3 flex gap-2">
                            <button onClick={() => { if (confirm('Clear all bookings?')) { setBookings([]); } }} className="btn-ghost">Clear</button>
                            <button onClick={() => { const csv = bookings.map(b => `${b.id},${b.name},${b.phone},${b.serviceName},${b.date},${b.time},${b.price},${b.address},${b.status}`).join('\n'); const blob = new Blob([csv], { type: 'text/csv' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'bookings.csv'; a.click(); URL.revokeObjectURL(url); }} className="btn-ghost">Export CSV</button>
                        </div>
                    </aside>
                </main>

                {/* Confirmation modal */}
                {showConfirm && (
                    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
                        <div className="bg-white rounded-xl p-6 w-full max-w-lg">
                            <h3 className="text-lg font-semibold mb-2">Confirm your booking</h3>
                            <div className="text-sm text-gray-700 space-y-2 mb-4">
                                <div><strong>Service:</strong> {selectedService.name}</div>
                                <div><strong>Stylist:</strong> {STYLISTS.find((s) => s.id === form.stylistId)?.name || '—'}</div>
                                <div><strong>Date & time:</strong> {form.date} {form.time}</div>
                                <div><strong>Name:</strong> {form.name} · <strong>Phone:</strong> {form.phone}</div>
                                <div><strong>Address:</strong> {form.address}</div>
                                <div><strong>Estimated:</strong> ₹{selectedService.price}</div>
                                {form.notes && <div><strong>Notes:</strong> {form.notes}</div>}
                            </div>

                            <div className="flex justify-end gap-3">
                                <button onClick={() => setShowConfirm(false)} className="btn-ghost">Back</button>
                                <button onClick={confirmBooking} className="btn-primary">Confirm booking</button>
                            </div>
                        </div>
                    </div>
                )}

                <footer className="mt-8 text-center text-sm text-gray-500">
                    Built for demo — customize services, pricing, and hook up a real backend (Firebase, Supabase, or your own API) to persist bookings server-side.
                </footer>
            </div>

            {/* Styles for inputs / buttons (Tailwind utility classes expected) */}
            <style jsx>{`
        .input { padding: 0.6rem; border-radius: 0.6rem; border: 1px solid #e5e7eb; }
        .btn-primary { background: linear-gradient(90deg, #7c3aed, #06b6d4); color: white; padding: 0.5rem 0.9rem; border-radius: 0.6rem; font-weight: 600; }
        .btn-ghost { padding: 0.45rem 0.7rem; border-radius: 0.5rem; border: 1px solid #e6e6e6; background: white; }
      `}</style>
        </div>
    );
}
