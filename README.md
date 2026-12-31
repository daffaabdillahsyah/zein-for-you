# A little something

A tiny neon world: a cat walks in holding a rose, the rose drops, a letter opens, and it
asks one small question. A sweet yes saves the reply to Supabase.

Built as a plain static site, so it opens on any phone or laptop from one link.

## Files
- `index.html` the page
- `css/style.css` the neon look and the animation
- `js/app.js` the story timeline and the save logic
- `js/config.js` the public Supabase settings (safe to share)
- `supabase_schema.sql` the one table this uses

## Database setup
1. Open your Supabase project.
2. Go to SQL Editor and run the contents of `supabase_schema.sql`.
3. That is it. Replies land in Table editor under `responses`.

## Notes
- Only the Supabase publishable key lives in this repo. That key is meant to be public and
  can only insert a reply, nothing more. The secret key is never stored here.
- Hosted with GitHub Pages.
