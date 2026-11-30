import { lazy, Suspense, useState } from "react";
import { Routes, Route, NavLink, Link, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import Home from "./pages/Home";
// Les pages 3D sont chargées à la demande (lazy) pour la performance
const Records = lazy(() => import("./pages/Records"));
const About = lazy(() => import("./pages/About"));
const Songs = lazy(() => import("./pages/Songs"));
const Community = lazy(() => import("./pages/Community"));
const Submit = lazy(() => import("./pages/Submit"));
const Films = lazy(() => import("./pages/Films"));
const SubmitFilm = lazy(() => import("./pages/SubmitFilm"));
const Movies = lazy(() => import("./pages/Movies"));
const LINKS: [string, string][] = [
  ["/a-propos", "A Propos"],
  ["/mes-musiques", "Mes Musiques"],
  ["/mes-films", "Mes Films"],
  ["/a-decouvrir", "Vos Musiques"],
  ["/ajouter", "Ajouter une musique"],
  ["/films", "Vos Films"],
  ["/ajouter-film", "Ajouter un film"],
  ["/communaute", "Communauté"],
];
export default function App() {
  const loc = useLocation();
  const [open, setOpen] = useState(false);
  return (
    <>
      <header className="nav">
        <Link
          to="/"
          style={{ font: "800 20px Archivo" }}
          onClick={() => setOpen(false)}
        >
          VF●
        </Link>
        <button
          className="burger mono"
          style={{ color: "#fff", zIndex: 70, fontSize: open ? 18 : 11, letterSpacing: open ? 0 : ".12em", padding: open ? "8px 10px" : "10px 4px" }}
          aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? "✕" : "MENU"}
        </button>
        <nav className={open ? "open" : ""}>
          {LINKS.map(([to, l]) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => (isActive ? "on" : "")}
              onClick={() => setOpen(false)}
            >
              {l}
            </NavLink>
          ))}
        </nav>
      </header>
      <AnimatePresence mode="wait">
        <motion.main
          key={loc.pathname}
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.55, ease: [0.7, 0, 0.2, 1] }}
        >
          <Suspense fallback={<div className="page mono">Chargement…</div>}>
            <Routes location={loc}>
              <Route path="/" element={<Home />} />
              <Route path="/a-propos" element={<About />} />
              <Route path="/mes-musiques" element={<Records />} />
              <Route path="/mes-films" element={<Movies />} />
              <Route path="/a-decouvrir" element={<Songs />} />
              <Route path="/communaute" element={<Community />} />
              <Route path="/ajouter" element={<Submit />} />
              <Route path="/films" element={<Films />} />
              <Route path="/ajouter-film" element={<SubmitFilm />} />
            </Routes>
          </Suspense>
        </motion.main>
      </AnimatePresence>
    </>
  );
}