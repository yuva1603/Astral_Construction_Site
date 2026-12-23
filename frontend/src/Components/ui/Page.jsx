import { motion } from 'motion/react';
import { Helmet } from 'react-helmet-async';

// Only opacity moves here: a transform would break the pinned sections inside
export const Page = ({ title, description, className = '', children }) => (
  <motion.main id="main" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }} className={`min-h-svh ${className}`}>
    <Helmet>
      <title>{`${title} | Nilaveen Estates`}</title>
      <meta name="description" content={description} />
    </Helmet>
    {children}
  </motion.main>
);

export const PageHead = ({ title, children }) => (
  <header className="on-dark bg-ink text-foam pt-36 pb-14 md:pt-48 md:pb-20">
    <div className="wrap grid gap-6 lg:grid-cols-[1.5fr_1fr] lg:items-end">
      <motion.h1 className="display d-xl" initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}>{title}</motion.h1>
      <div className="lead text-mist">{children}</div>
    </div>
  </header>
);

export default Page;
