import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { motion, AnimatePresence, useScroll, useSpring } from 'motion/react';
import { Menu, X } from 'lucide-react';
import { useDispatch } from 'react-redux';
import { openEnquiryModal } from '../../store/enquirySlice';

const LINKS = [['Projects', '/projects'], ['About', '/about'], ['Buying from abroad', '/nri'], ['Contact', '/contact']];

export const Navbar = () => {
  const dispatch = useDispatch();
  const location = useLocation();
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 200, damping: 40 });

  const [lastLocation, setLastLocation] = useState(location.key);
  if (lastLocation !== location.key) {
    setLastLocation(location.key);
    setOpen(false);
  }

  // Clear at the top of a page and over the 3D scene, where no text scrolls behind the bar
  useEffect(() => {
    const check = () => {
      const tower = document.querySelector('#tower');
      setSolid(tower ? tower.getBoundingClientRect().bottom < 70 : window.scrollY > 24);
    };
    check();
    const timer = setTimeout(check, 900);
    window.addEventListener('scroll', check, { passive: true });
    return () => { clearTimeout(timer); window.removeEventListener('scroll', check); };
  }, [location.pathname]);

  return (
    <header className={`fixed inset-x-0 top-0 z-40 transition-colors duration-300 ${solid || open ? 'bg-foam text-ink border-b border-line' : 'text-foam'}`}>
      <div className="wrap flex items-center justify-between h-18 gap-6">
        <Link to="/" className="flex items-baseline gap-2.5 py-2">
          <span className="display text-[1.55rem]">Nilaveen</span>
          <span className="text-[0.9rem] opacity-80">portfolio demo</span>
        </Link>
        <nav aria-label="Main" className="hidden lg:flex items-center gap-8 font-medium">
          {LINKS.map(([name, to]) => (
            <NavLink key={to} to={to} className={({ isActive }) => `py-2 border-b-2 transition-colors ${isActive ? 'border-boat' : 'border-transparent hover:border-current'}`}>{name}</NavLink>
          ))}
          <button type="button" className="btn" onClick={() => dispatch(openEnquiryModal())}>Enquire</button>
        </nav>
        <button type="button" className="lg:hidden grid place-items-center size-11" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
      </div>
      <motion.div className="h-0.5 bg-boat origin-left" style={{ scaleX: progress }} aria-hidden="true" />
      <AnimatePresence>
        {open && (
          <motion.nav aria-label="Mobile" initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} transition={{ duration: 0.3 }} className="lg:hidden overflow-hidden bg-foam">
            <div className="wrap grid gap-1 py-5">
              {LINKS.map(([name, to]) => <Link key={to} to={to} className="display d-md py-3 border-b border-line">{name}</Link>)}
              <button type="button" className="btn mt-4" onClick={() => { setOpen(false); dispatch(openEnquiryModal()); }}>Enquire</button>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
};

export default Navbar;
