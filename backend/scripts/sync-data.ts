import { load } from 'cheerio';
import { Pool } from 'pg';
import { randomUUID } from 'node:crypto';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL ?? 'postgresql:///petmatch',
});

async function initialize() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS shelters (
      id TEXT PRIMARY KEY, external_id TEXT UNIQUE, name TEXT NOT NULL,
      siret TEXT UNIQUE, address TEXT, postal_code TEXT, city TEXT,
      latitude DOUBLE PRECISION, longitude DOUBLE PRECISION,
      phone TEXT, email TEXT, website TEXT, species TEXT[] DEFAULT '{}',
      source TEXT NOT NULL, source_url TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS animals (
      id TEXT PRIMARY KEY, external_id TEXT UNIQUE NOT NULL, name TEXT NOT NULL,
      species TEXT NOT NULL, breed TEXT, sex TEXT, age_text TEXT, age_months INTEGER,
      city TEXT, postal_code TEXT, description TEXT, image_url TEXT,
      source_url TEXT NOT NULL, source TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'available',
      shelter_id TEXT REFERENCES shelters(id),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  // Histoire de l'animal : jamais écrasée par la synchronisation.
  await pool.query(`
    ALTER TABLE animals
      ADD COLUMN IF NOT EXISTS story TEXT,
      ADD COLUMN IF NOT EXISTS arrival_reason TEXT,
      ADD COLUMN IF NOT EXISTS arrived_on DATE;
  `);
}

async function syncGovernmentShelters() {
  for (const query of [
    'refuge',
    'protection animale',
    'protection des animaux',
    'SPA',
    'association animaux',
  ]) {
    const response = await fetch(
      `https://recherche-entreprises.api.gouv.fr/search?q=${encodeURIComponent(query)}&per_page=100`,
    );
    if (!response.ok) continue;
    const payload = await response.json();

    for (const result of payload.results ?? []) {
      const seat = result.siege;
      if (!seat?.siret) continue;
      await pool.query(`
        INSERT INTO shelters (
          id, external_id, name, siret, address, postal_code, city,
          latitude, longitude, source, source_url, updated_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,NOW())
        ON CONFLICT (external_id) DO UPDATE SET
          name=EXCLUDED.name, address=EXCLUDED.address,
          postal_code=EXCLUDED.postal_code, city=EXCLUDED.city,
          latitude=EXCLUDED.latitude, longitude=EXCLUDED.longitude,
          updated_at=NOW()
      `, [
        randomUUID(), `sirene-${seat.siret}`, result.nom_complet,
        seat.siret, seat.adresse, seat.code_postal, seat.libelle_commune,
        seat.latitude ? Number(seat.latitude) : null,
        seat.longitude ? Number(seat.longitude) : null,
        'recherche-entreprises.api.gouv.fr',
        `https://annuaire-entreprises.data.gouv.fr/entreprise/${result.siren}`,
      ]);
    }
  }
}

async function syncSecondeChanceAnimals() {
  const response = await fetch('https://www.secondechance.org/adoption');
  if (!response.ok) throw new Error(`Seconde Chance returned ${response.status}`);
  const $ = load(await response.text());

  for (const element of $('a[href^="/animal/"]').toArray()) {
    const link = $(element);
    const href = link.attr('href');
    if (!href) continue;
    const externalId = href.split('/').pop();
    if (!externalId) continue;

    const image = link.find('img').attr('src');
    const text = link.text().replace(/\s+/g, ' ').trim();
    const pieces = text.split(/\s{2,}|(?<=\))\s+/).map((part) => part.trim()).filter(Boolean);
    const alt = link.find('img').attr('alt')?.replace(/- adoption en cours$/i, '').trim();
    const name = alt && alt.length > 1 && alt.length < 60
      ? alt
      : pieces[0]?.replace(/^(Chien Urgent|Chien|Chat)\s+/i, '') ?? 'Animal';
    const breed = pieces.find((part) =>
      /CHIEN|CHAT|EUROPÉEN|CROISÉ|CORG|PODENCO|SIAMOIS|BENGAL|CHIHUAHUA|TERRIER|BERGER/.test(part),
    );
    const shelter = pieces.find((part) => /[A-Za-zÀ-ÿ]/.test(part) && !part.includes(name) && part !== breed);

    await pool.query(`
      INSERT INTO animals (
        id, external_id, name, species, breed, age_text, city,
        image_url, source_url, source, status, updated_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'available',NOW())
      ON CONFLICT (external_id) DO UPDATE SET
        name=EXCLUDED.name, species=EXCLUDED.species, breed=EXCLUDED.breed,
        age_text=EXCLUDED.age_text, city=EXCLUDED.city,
        image_url=EXCLUDED.image_url, source_url=EXCLUDED.source_url,
        updated_at=NOW()
    `, [
      randomUUID(), externalId, name,
      /CHAT|CHATON|EUROPÉEN|SIAMOIS|BENGAL/.test(breed ?? text) ? 'Chat' : 'Chien',
      breed ?? null,
      text.match(/(\d+\s+(?:ans?|mois).*?)(?:\s[A-ZÀ-Ÿ])/i)?.[1] ?? null,
      shelter?.match(/\((\d{2,3})\)/)?.[1] ?? null,
      image?.startsWith('http') ? image : `https://www.secondechance.org${image}`,
      `https://www.secondechance.org${href}`,
      'secondechance.org',
    ]);
  }
}

async function syncSecondeChanceShelters() {
  const response = await fetch('https://www.secondechance.org/refuges');
  if (!response.ok) throw new Error(`Seconde Chance refuges returned ${response.status}`);
  const $ = load(await response.text());

  for (const element of $('a[href^="/refuge/"]').toArray()) {
    const link = $(element);
    const href = link.attr('href');
    if (!href) continue;
    const slug = href.split('/').pop();
    if (!slug) continue;
    const heading = link.find('h2, h3, strong').first().text().trim();
    const text = link.text().replace(/\s+/g, ' ').trim();
    const name = heading || text.split(/\d+\s+(?:animaux?|animal)/i)[0]?.trim();
    if (!name) continue;
    const cityMatch = text.match(/([A-ZÀ-Ÿ][A-ZÀ-Ÿ\s'-]+)\s*\((\d{2,3})\)/);
    const city = cityMatch?.[1]?.trim() ?? null;
    const postalCode = cityMatch?.[2] ?? null;
    const image = link.find('img').attr('src');

    await pool.query(`
      INSERT INTO shelters (
        id, external_id, name, city, postal_code, website,
        source, source_url, updated_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,NOW())
      ON CONFLICT (external_id) DO UPDATE SET
        name=EXCLUDED.name, city=EXCLUDED.city,
        postal_code=EXCLUDED.postal_code,
        source_url=EXCLUDED.source_url, updated_at=NOW()
    `, [
      randomUUID(), `secondechance-${slug}`, name,
      city, postalCode,
      `https://www.secondechance.org${href}`,
      'secondechance.org',
      `https://www.secondechance.org${href}`,
    ]);
  }
}

await initialize();
await syncGovernmentShelters();
await syncSecondeChanceAnimals();
await syncSecondeChanceShelters();
console.log('Pet-Match data synchronization complete');
await pool.end();
