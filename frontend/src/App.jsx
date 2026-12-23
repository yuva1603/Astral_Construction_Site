import { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig } from 'motion/react';
import { Toaster } from 'react-hot-toast';
import Navbar from './Components/layout/Navbar';
import Footer from './Components/layout/Footer';
import EnquiryModal from './Components/layout/EnquiryModal';
import { useSmoothScroll } from './hooks/useSmoothScroll';
import { useLiveData } from './live/useLiveData';

const Home = lazy(() => import('./pages/Home'));
const About = lazy(() => import('./pages/About'));
const Projects = lazy(() => import('./pages/Projects'));
const ProjectDetail = lazy(() => import('./pages/ProjectDetail'));
const NRI = lazy(() => import('./pages/NRI'));
const Contact = lazy(() => import('./pages/Contact'));
const Dashboard = lazy(() => import('./pages/admin/Dashboard'));
const NotFound = lazy(() => import('./pages/NotFound'));

const Pages = () => {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait" onExitComplete={() => window.scrollTo({ top: 0, behavior: 'instant' })}>
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/projects" element={<Projects />} />
        <Route path="/project/:slug" element={<ProjectDetail />} />
        <Route path="/nri" element={<NRI />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/admin" element={<Dashboard />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </AnimatePresence>
  );
};

const Shell = () => {
  useSmoothScroll();
  useLiveData();
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:top-3 focus:left-3 btn">Skip to content</a>
      <Navbar />
      <Suspense fallback={<div className="min-h-svh bg-ink" />}>
        <Pages />
      </Suspense>
      <Footer />
      <EnquiryModal />
      <Toaster position="top-right" />
    </>
  );
};

const App = () => (
  <MotionConfig reducedMotion="user">
    <Router>
      <Shell />
    </Router>
  </MotionConfig>
);

export default App;
