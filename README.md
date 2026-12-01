# Mumo Website Studio

A Mumo **Settings → Website** editor that creates a website from existing business data. POS values populate the site by default; website-only overrides never change POS records. The builder uses Mumo's orange-and-blue palette, while each customer website keeps its own editable brand colours.

## What is included

- Automatic templates and wording based on the business type in Mumo. Restaurants and cafés use food/drink menus; salons and barbershops use service listings with durations; other Mumo business types use the default product catalogue.
- Mock Mumo tables for organisations, branches, business hours, menu groups, items, promotions, floor sections, and tables.
- POS-prefilled business/contact/social information with website-only overrides. Business type, currency, time zone, hours, catalogue, prices, availability, stock, and promotion terms remain POS-owned.
- Website-only draft settings for tagline, about text, colours, font, images, WhatsApp, social URLs, featured items/promotions, and price visibility.
- Live desktop and mobile previews, image uploads (PNG/JPG/WebP, 2 MB maximum), immediate publishing, and scheduled website publishing.
- Social links for Instagram, TikTok, X, and Facebook open the supplied HTTPS URLs; blank links stay hidden.
- A public page that serves only a publish-time, explicitly whitelisted snapshot. Legal name, tax ID, user and role data, costs, sales, floor sections, and tables are not part of that snapshot.
- Row-level security for owner-scoped mock data and draft settings. Public customers can retrieve a published snapshot, but cannot read draft rows.

Table booking, enquiries, custom domains, online ordering, and payments are not included. Promotion selection only controls which POS offers/items appear; it does not edit POS prices or discount terms.

## Run locally

1. Install dependencies:

   ```sh
   npm install
   ```

2. Create a Supabase project and run both migrations, in order, in its SQL Editor:

   - `supabase/migrations/202611300001_website_builder.sql`
   - `supabase/migrations/202611300002_mumo_website_sync.sql`

   The second migration adds the mock Mumo schema, secure sync/publish functions, public-site storage, and the 2 MB image-bucket limits.

3. Create `.env.local` in the project root and add the Supabase project URL and **anon/public** key from Project Settings → API:

   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-public-anon-key
   ```

   Never put a Supabase service-role key in the frontend.

4. Start the development server:

   ```sh
   npm run dev
   ```

5. Sign in with an existing Mumo business account. There is no customer account-creation flow in Website settings. For the Supabase trial, provision a test user through the project's admin tooling; production authentication should reuse the signed-in Mumo POS session. The first mock sign-in provisions sample Mumo data for that account. The template type is read from trusted `app_metadata.business_type` when provided; it defaults to `cafe`. Supported values are `restaurant`, `cafe`, `salon`, `barbershop`, `retail`, `pharmacy`, `supermarket`, `hardware`, and `wholesale`.

6. Select **Create website**, choose featured POS items/offers, customize website-only fields, save the draft, and publish now or schedule a future publish. The public route is `/s/<website-address>`. A scheduled snapshot becomes public when its scheduled time has passed; customers loading the page after that time see the new version.

Without Supabase environment variables, the app opens in sample preview mode. Preview editing works in memory, but cloud saving and public publishing are disabled.
The sample public page is available at `/s/mumo-cafe` in this offline mode.

## Data and publishing model

The editor loads operational data from `get_website_editor_data()`. POS details are only saved as website overrides when the owner changes them; the underlying mock POS rows remain unchanged. Social URLs default to the POS links and can be overridden for the site. Publishing calls `publish_website(branch_id, publish_at)`, which composes an allowlisted snapshot from current mock POS tables and website settings. Customers read it through `get_published_site(address)`. A scheduled snapshot does not replace the current public version until its publish time.

The mock marketing data is business-type-aware. Owners can feature available catalogue items and active POS promotions, but the POS remains authoritative for item details, prices, promotion text, and dates. The public page hides expired or inactive promotions.

The mock schema is a development stand-in. Before connecting production Mumo, map the read function and publish function to the real tenant/branch tables, map POS social URLs and promotions, reuse Mumo authentication, and confirm the business-type values with the Mumo schema.

## Checks

```sh
npm run build
npm run lint
```
# mumo_website_studio
