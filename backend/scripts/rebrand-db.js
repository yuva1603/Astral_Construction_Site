// Replaces the old Voora demo data in an existing database with the Nilaveen demo data.
//   node scripts/rebrand-db.js         shows what would change
//   node scripts/rebrand-db.js --yes   makes the change
// Enquiries and contact messages are not touched.
require('dotenv').config();
const mongoose = require('mongoose');
const Project = require('../models/Project');
const Blog = require('../models/Blog');
const User = require('../models/User');
const seedDatabase = require('../config/dbSeed');

const OLD_SLUG = { slug: /^voora-/ };
const OLD_BLOG = { $or: [{ slug: /^voora-/ }, { title: /voora/i }, { content: /voora/i }] };
const OLD_ADMIN = { username: 'voora_admin' };

const run = async () => {
  const apply = process.argv.includes('--yes');
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is not set');
  if (apply && !(process.env.ADMIN_USERNAME && process.env.ADMIN_PASSWORD)) {
    throw new Error('Set ADMIN_USERNAME and ADMIN_PASSWORD first, or nobody can sign in after the old admin is removed');
  }

  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
  const oldProjects = await Project.find(OLD_SLUG).select('slug');
  const oldBlogs = await Blog.find(OLD_BLOG).select('slug');
  const oldAdmin = await User.countDocuments(OLD_ADMIN);
  console.log('Projects to replace:', oldProjects.map((p) => p.slug));
  console.log('Blog posts to replace:', oldBlogs.map((b) => b.slug));
  console.log('Old default admin account to remove:', oldAdmin);

  if (!apply) {
    console.log('Nothing changed. Run again with --yes to apply.');
    return;
  }

  // Add the new data first, so a failure here leaves the old data in place.
  await seedDatabase({ force: true });
  await Project.deleteMany(OLD_SLUG);
  await Blog.deleteMany(OLD_BLOG);
  await User.deleteMany(OLD_ADMIN);
  console.log('Done.');
};

run()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
