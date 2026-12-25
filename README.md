# Rama Medical and General Stores

Website for Rama Medical and General Stores, B-38/1 Rathyatra Mahmoorganj Road, Sigra,
Varanasi: drug licences, qualified pharmacist, GST registration, store address and the medicine
list, in English and Hindi. The shop manages its medicines in a hidden admin page.

## Run on your computer

```bash
npm install
npm run dev
```

Open http://localhost:3000. For the admin, put these in `.env.local` (see below) and restart.

## Put it on Vercel

Import this repository in Vercel, then in **Project → Settings → Environment Variables** add:

| Variable | What it is |
| --- | --- |
| `ADMIN_PATH` | The secret admin address, at least 8 letters, digits, `-` or `_` (no `/`). With `rama-stock-7k2m9q` the admin is at `https://<site>/rama-stock-7k2m9q`. Choose your own and tell no one. |
| `ADMIN_PASSWORD` | The admin password. |
| `DATABASE_URL` | Set for you when you connect the database (next step). |

Then in **Project → Storage**, create a **Neon (Postgres)** database on the free plan and
connect it to this project. Redeploy after changing any variable.

### Why the admin is hidden

`/admin` answers "page not found", exactly like an address that does not exist. The admin only
opens at the secret `ADMIN_PATH`, which lives in Vercel and never in this (public) repository
(`src/proxy.ts`, `src/lib/adminPath.ts`). The password still protects the page; the secret
address only hides it. To change the address, change `ADMIN_PATH` and redeploy; the old address
stops working and everyone is logged out.

Without `ADMIN_PATH` the admin cannot be opened at all. Without a database the website shows
no medicine list, and the admin says that no database is connected.

## Medicines

The medicine list appears on the website once the first medicine is added.

**From a sheet (many at once):** in the admin, click *Download the sample sheet*, fill one row
per medicine and click **Upload sheet**. You see every change before it is saved.

- Columns: Brand Name, Generic Name / Salt, Company, Pack Size, Quantity, MRP, PTR, PTC. Only
  Brand Name and Quantity are required. Batch No, Expiry (MM/YYYY), Schedule and Category may be
  added.
- The first upload adds every medicine. Each later upload updates the quantity and prices of
  medicines with the same Brand Name and Pack Size, and adds new ones. Medicines missing from the
  sheet stay as they are; nothing is deleted. An empty cell keeps the saved value.
- **Download sheet** gives the current list with IDs in the same format, ready to edit and upload.

**By hand:** **Add medicine**, the pencil (edit), the bin (delete), or change a quantity in the
table and press Save.

PTR is shown on the public website. To show it only in the admin, set `showPtrPublicly` to
`false` in `src/data/storeData.ts`.

## Change the details

Everything else shown is in `src/data/storeData.ts`, taken from the shop's documents:

- Form 20 and Form 21 retention certificates of 05/02/2025 (FSDA UP)
- GST registration certificate (Form GST REG-06)
- The pharmacist's Uttar Pradesh Pharmacy Council registration card

**Phone:** `phone` is empty, so no call buttons are shown. Put the shop's number there (for
example `"+91 98765 43210"`) and the call buttons appear.

Both drug licences and the pharmacist's registration are valid up to **31 December 2027**.

Keep the photos of the documents out of this folder: `.gitignore` skips `.jpeg` and `.jpg` files.
