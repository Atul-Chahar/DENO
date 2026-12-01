"""Vercel entrypoints. Vercel resolves entrypoints as files under the project root, so these
thin modules re-export the real app and queue subscriber from the installed workspace packages."""
