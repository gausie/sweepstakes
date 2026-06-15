import clsx from "clsx";
import { NavLink } from "react-router";

const links = [
  { to: "/", label: "Leaderboard", end: true },
  { to: "/setup", label: "Setup & draw", end: false },
];

export default function Nav() {
  return (
    <nav className="flex items-center gap-1">
      {links.map((link) => (
        <NavLink
          key={link.to}
          to={link.to}
          end={link.end}
          className={({ isActive }) =>
            clsx(
              "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
              isActive
                ? "bg-emerald-600 text-white"
                : "text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800",
            )
          }
        >
          {link.label}
        </NavLink>
      ))}
    </nav>
  );
}
