import { LogOut, Menu, TicketCheck, X } from "lucide-react";
import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-none border-b-2 px-3 py-2 text-sm font-medium transition-colors ${
    isActive
      ? "border-black text-black"
      : "border-transparent text-gray-600 hover:border-gray-200 hover:text-black"
  }`;

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  const links = (
    <>
      {user && <NavLink to="/events" className={linkClass} onClick={close}>Events</NavLink>}
      {user && <NavLink to="/bookings" className={linkClass} onClick={close}>My bookings</NavLink>}
      {user?.role === "admin" && <NavLink to="/admin" className={linkClass} onClick={close}>Admin</NavLink>}
    </>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-gray-200 bg-white print:hidden">
      <nav aria-label="Main" className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link to={user ? "/events" : "/"} className="flex items-center gap-2 font-display text-xl font-extrabold tracking-tight text-black">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-black">
            <TicketCheck size={19} className="text-white" aria-hidden />
          </span>
          <span className="tracking-[0.08em]">EVENTRA</span>
        </Link>

        <div className="hidden items-center gap-1 md:flex">{links}</div>

        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              <span className="text-sm text-mute">{user.name}</span>
              <button type="button" className="btn-ghost px-3" onClick={() => { logout(); navigate("/"); }}>
                <LogOut size={16} aria-hidden /> Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-ghost">Log in</Link>
              <Link to="/register" className="btn-primary">Sign up</Link>
            </>
          )}
        </div>

        <button type="button" className="grid h-11 w-11 place-items-center rounded-lg text-black transition-colors hover:bg-gray-100 md:hidden" aria-expanded={open} aria-controls="mobile-menu"
                aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen((v) => !v)}>
          {open ? <X size={22} aria-hidden /> : <Menu size={22} aria-hidden />}
        </button>
      </nav>

      {open && (
        <div id="mobile-menu" className="space-y-1 border-t border-gray-200 px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">{links}</div>
          <div className="flex gap-2 pt-2">
            {user ? (
              <button type="button" className="btn-ghost w-full" onClick={() => { close(); logout(); navigate("/"); }}>
                <LogOut size={16} aria-hidden /> Log out ({user.name})
              </button>
            ) : (
              <>
                <Link to="/login" className="btn-ghost flex-1" onClick={close}>Log in</Link>
                <Link to="/register" className="btn-primary flex-1" onClick={close}>Sign up</Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
