# Rama Medical and General Stores

Public information website for Rama Medical and General Stores, B-38/1 Rathyatra Mahmoorganj
Road, Sigra, Varanasi: drug licences, qualified pharmacist, GST registration and store address,
in English and Hindi. No product list, no database, no admin page.

## Run on your computer

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Put it on Vercel

Push this folder to its own Git repository and import it in Vercel. No environment variables
are needed.

## Change the details

Everything shown is in `src/data/storeData.ts`, taken from the shop's documents:

- Form 20 and Form 21 retention certificates of 05/02/2025 (FSDA UP)
- GST registration certificate (Form GST REG-06)
- The pharmacist's Uttar Pradesh Pharmacy Council registration card

**Phone:** `phone` is empty, so no call buttons are shown. Put the shop's number there (for
example `"+91 98765 43210"`) and the call buttons appear.

Both drug licences and the pharmacist's registration are valid up to **31 December 2027**.

Keep the photos of the documents out of this folder: `.gitignore` skips `.jpeg` and `.jpg` files.
