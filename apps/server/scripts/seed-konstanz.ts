#!/usr/bin/env tsx
/**
 * Seed-Script: 10 Dummy-Nutzer in Landkreis Konstanz
 *
 * Landkreis Konstanz: lat 47.66–47.91, lng 8.92–9.38
 * Zentrum: 47.72, 9.18
 *
 * Setup:  cd apps/server && npx tsx scripts/seed-konstanz.ts
 * Reset:  cd apps/server && npx tsx scripts/seed-konstanz.ts --reset
 */
import { db, readPool, writePool } from '../src/db/client.js';
import { users, groups, userGroups, products } from '../src/db/schema.js';
import { hash } from 'bcryptjs';
import { sql } from 'drizzle-orm';

// Realistische Konstanz-Adressen + Koordinaten
const KONSTANZ_LOCATIONS = [
  { street: 'Hussenstraße 12', city: 'Konstanz', zip: '78462', lat: 47.661, lng: 9.175 }, // Altstadt
  { street: 'Zähringerplatz 5', city: 'Konstanz', zip: '78464', lat: 47.724, lng: 9.170 }, // Paradies
  { street: 'Mainaustraße 36', city: 'Konstanz', zip: '78464', lat: 47.718, lng: 9.155 }, // Petershausen
  { street: 'Wessenbergstraße 45', city: 'Konstanz', zip: '78462', lat: 47.663, lng: 9.178 }, // Altstadt Süd
  { street: 'Schänzleweg 3', city: 'Konstanz', zip: '78467', lat: 47.698, lng: 9.190 }, // Wollmatingen
  { street: 'Bücklestraße 1', city: 'Konstanz', zip: '78467', lat: 47.692, lng: 9.170 }, // Industrie
  { street: 'Königstraße 22', city: 'Radolfzell', zip: '78315', lat: 47.740, lng: 8.970 }, // Radolfzell
  { street: 'Schaffhauser Straße 8', city: 'Singen', zip: '78224', lat: 47.760, lng: 8.840 }, // Singen
  { street: 'Marktplatz 1', city: 'Stockach', zip: '78333', lat: 47.850, lng: 9.010 }, // Stockach
  { street: 'Bahnhofstraße 7', city: 'Tuttlingen', zip: '78532', lat: 47.985, lng: 8.825 }, // Tuttlingen
];

// 10 Nutzer
const DUMMY_USERS = [
  { firstName: 'Anna', lastName: 'Bauer', email: 'anna.bauer@wirtschaft.local' },
  { firstName: 'Ben', lastName: 'Müller', email: 'ben.mueller@wirtschaft.local' },
  { firstName: 'Clara', lastName: 'Schmid', email: 'clara.schmid@wirtschaft.local' },
  { firstName: 'David', lastName: 'Weber', email: 'david.weber@wirtschaft.local' },
  { firstName: 'Emma', lastName: 'Fischer', email: 'emma.fischer@wirtschaft.local' },
  { firstName: 'Felix', lastName: 'Berger', email: 'felix.berger@wirtschaft.local' },
  { firstName: 'Greta', lastName: 'Hoffmann', email: 'greta.hoffmann@wirtschaft.local' },
  { firstName: 'Hans', lastName: 'Koch', email: 'hans.koch@wirtschaft.local' },
  { firstName: 'Ida', lastName: 'Richter', email: 'ida.richter@wirtschaft.local' },
  { firstName: 'Jonas', lastName: 'Wolf', email: 'jonas.wolf@wirtschaft.local' },
];

// BUSINESS Groups
const DUMMY_GROUPS = [
  {
    name: 'Bioland Hof Bauer',
    type: 'BUSINESS' as const,
    subcategory: 'LANDWIRTSCHAFT',
    description: 'Bio-zertifizierter Familienbetrieb mit Gemüse, Obst und Eiern aus artgerechter Haltung.',
    avatarUrl: null,
    isVerified: true,
  },
  {
    name: 'Tischlerei Weber & Söhne',
    type: 'BUSINESS' as const,
    subcategory: 'HANDWERK',
    description: 'Traditionsreiche Schreinerei für Möbel nach Maß, Fenster und Innenausbau.',
    avatarUrl: null,
    isVerified: true,
  },
  {
    name: 'Café am See',
    type: 'BUSINESS' as const,
    subcategory: 'GASTRO',
    description: 'Gemütliches Café mit Kuchen, Kaffee und kleinen Speisen — direkt am Bodensee.',
    avatarUrl: null,
    isVerified: false,
  },
  {
    name: 'Physio & Wellness Huber',
    type: 'BUSINESS' as const,
    subcategory: 'GESUNDHEIT',
    description: 'Physiotherapie, Massagen und Wellness-Behandlungen für Körper und Geist.',
    avatarUrl: null,
    isVerified: true,
  },
  {
    name: 'Bildungswerk Bodensee',
    type: 'BUSINESS' as const,
    subcategory: 'BILDUNG',
    description: 'Volkshochschule mit Kursen in Sprachen, IT und Persönlichkeitsentwicklung.',
    avatarUrl: null,
    isVerified: true,
  },
  {
    name: 'Haus & Garten Service Koch',
    type: 'BUSINESS' as const,
    subcategory: 'DIENSTLEISTUNG',
    description: 'Gartenpflege, Haushaltsnahe Dienstleistungen und kleine Reparaturen.',
    avatarUrl: null,
    isVerified: false,
  },
  {
    name: 'Obst- und Weinkiste Konstanz',
    type: 'BUSINESS' as const,
    subcategory: 'LANDWIRTSCHAFT',
    description: 'Direktvermarktung von regionalem Obst, Gemüse und Bodensee-Weinen.',
    avatarUrl: null,
    isVerified: true,
  },
  {
    name: 'Dienstleistungen am Bodensee',
    type: 'BUSINESS' as const,
    subcategory: 'DIENSTLEISTUNG',
    description: 'Reinigungsdienste, Entrümpelung und Winterdienst für Privathaushalte.',
    avatarUrl: null,
    isVerified: false,
  },
];

// Produkte pro Gruppe
const GROUP_PRODUCTS: Array<{ groupIdx: number; products: Array<{ name: string; category: string; unit: string; priceCents: number; stockQuantity: number; description: string }> }> = [
  {
    groupIdx: 0, // Bioland Hof Bauer
    products: [
      { name: 'Bio-Kartoffeln', category: 'GEMUESE', unit: 'kg', priceCents: 280, stockQuantity: 200, description: 'Festkochend, aus eigenem Anbau' },
      { name: 'Bio-Möhren', category: 'GEMUESE', unit: 'kg', priceCents: 320, stockQuantity: 150, description: 'Süß und knackig' },
      { name: 'Freilandeier', category: 'TIEREPRODUKTE', unit: 'stueck', priceCents: 60, stockQuantity: 80, description: 'Von glücklichen Hühnern' },
      { name: 'Bio-Äpfel', category: 'OBST', unit: 'kg', priceCents: 350, stockQuantity: 300, description: 'Sortenrein, keine Pestizide' },
      { name: 'Bio-Zwiebeln', category: 'GEMUESE', unit: 'kg', priceCents: 250, stockQuantity: 180, description: 'Lagerfähig und aromatisch' },
    ],
  },
  {
    groupIdx: 1, // Tischlerei Weber
    products: [
      { name: 'Massivholz-Schreibtisch', category: 'MOEBEL', unit: 'stueck', priceCents: 89000, stockQuantity: 2, description: 'Eiche massiv, 160x80cm' },
      { name: 'Regal nach Maß', category: 'MOEBEL', unit: 'stueck', priceCents: 45000, stockQuantity: 5, description: 'Buche, 5 Böden, auf Maß' },
      { name: 'Holzspielzeug-Set', category: 'KLEINWAREN', unit: 'set', priceCents: 3500, stockQuantity: 20, description: 'Bauklötze + Puzzle, Buchenholz' },
    ],
  },
  {
    groupIdx: 2, // Café am See
    products: [
      { name: 'Hausgemachter Kuchen', category: 'GASTRO', unit: 'stueck', priceCents: 420, stockQuantity: 15, description: 'Täglich frisch, wechselnde Sorten' },
      { name: 'Kaffee Spezial', category: 'GETRAENKE', unit: 'tasse', priceCents: 350, stockQuantity: 999, description: 'Fairtrade, aus dem Bodenseeraum' },
      { name: 'Quiche Lorraine', category: 'GASTRO', unit: 'stueck', priceCents: 580, stockQuantity: 8, description: 'Frisch aus dem Ofen' },
    ],
  },
  {
    groupIdx: 3, // Physio & Wellness Huber
    products: [
      { name: 'Massage 60 Min', category: 'DIENSTLEISTUNG', unit: 'termin', priceCents: 6500, stockQuantity: 10, description: 'Rücken- oder Ganzkörper-Massage' },
      { name: 'Physiotherapie 45 Min', category: 'DIENSTLEISTUNG', unit: 'termin', priceCents: 7500, stockQuantity: 10, description: 'Medizinische Trainingstherapie' },
    ],
  },
  {
    groupIdx: 4, // Bildungswerk Bodensee
    products: [
      { name: 'Excel-Grundkurs', category: 'BILDUNG', unit: 'kurs', priceCents: 8900, stockQuantity: 20, description: '8 Abendtermine, 18–20 Uhr' },
      { name: 'Spanisch A1', category: 'BILDUNG', unit: 'kurs', priceCents: 14900, stockQuantity: 15, description: '16 Termine, Beginners' },
    ],
  },
  {
    groupIdx: 5, // Haus & Garten Service Koch
    products: [
      { name: 'Rasen mähen (bis 300m²)', category: 'DIENSTLEISTUNG', unit: 'einsatz', priceCents: 3500, stockQuantity: 50, description: 'Inklusive Rasenkanten' },
      { name: 'Heckenschneiden', category: 'DIENSTLEISTUNG', unit: 'einsatz', priceCents: 4500, stockQuantity: 50, description: 'Bis 2m Hecke' },
    ],
  },
  {
    groupIdx: 6, // Obst- und Weinkiste
    products: [
      { name: 'Obstkiste Saisonal', category: 'OBST', unit: 'kiste', priceCents: 2200, stockQuantity: 30, description: '5kg, wechselnd saisonal' },
      { name: 'Bodensee-Riesling 0.75l', category: 'WEIN', unit: 'flasche', priceCents: 890, stockQuantity: 100, description: 'Trocken, QbA, Jahrgang 2023' },
      { name: 'Apfelsaft 1l', category: 'SAFT', unit: 'liter', priceCents: 480, stockQuantity: 200, description: 'Direktsaft, naturtrüb' },
    ],
  },
  {
    groupIdx: 7, // Dienstleistungen am Bodensee
    products: [
      { name: 'Unterhaltsreinigung (2h)', category: 'DIENSTLEISTUNG', unit: 'einsatz', priceCents: 6000, stockQuantity: 50, description: 'Büroreinigung oder Privat' },
    ],
  },
];

const PASSWORD = 'Test1234!';

async function main() {
  const isReset = process.argv.includes('--reset');

  console.log('🌱 Starting Konstanz Seed...\n');

  if (isReset) {
    console.log('⚠️  RESET mode — deleting existing dummy data...');
    await db.execute(sql`DELETE FROM wirtschaft2.products WHERE group_id IN (SELECT id FROM wirtschaft2.groups WHERE name LIKE 'Bioland%' OR name LIKE 'Tischlerei%' OR name LIKE 'Café%' OR name LIKE 'Physio%' OR name LIKE 'Bildungswerk%' OR name LIKE 'Haus & Garten%' OR name LIKE 'Obst-%' OR name LIKE 'Dienstleistungen%')`);
    await db.execute(sql`DELETE FROM wirtschaft2.user_groups WHERE group_id IN (SELECT id FROM wirtschaft2.groups WHERE name LIKE 'Bioland%' OR name LIKE 'Tischlerei%' OR name LIKE 'Café%' OR name LIKE 'Physio%' OR name LIKE 'Bildungswerk%' OR name LIKE 'Haus & Garten%' OR name LIKE 'Obst-%' OR name LIKE 'Dienstleistungen%')`);
    await db.execute(sql`DELETE FROM wirtschaft2.groups WHERE name LIKE 'Bioland%' OR name LIKE 'Tischlerei%' OR name LIKE 'Café%' OR name LIKE 'Physio%' OR name LIKE 'Bildungswerk%' OR name LIKE 'Haus & Garten%' OR name LIKE 'Obst-%' OR name LIKE 'Dienstleistungen%'`);
    await db.execute(sql`DELETE FROM wirtschaft2.users WHERE email LIKE '%@wirtschaft.local'`);
    console.log('✅ Reset complete.\n');
  }

  // 1. Create Users
  console.log('👤 Creating 10 users...');
  const createdUsers = [];
  for (let i = 0; i < DUMMY_USERS.length; i++) {
    const u = DUMMY_USERS[i];
    const loc = KONSTANZ_LOCATIONS[i];
    const pwHash = await hash(PASSWORD, 10);
    const [user] = await db.insert(users).values({
      email: u.email,
      passwordHash: pwHash,
      firstName: u.firstName,
      lastName: u.lastName,
      role: 'CONSUMER',
      onboarded: true,
    }).returning();
    createdUsers.push({ ...user, loc });
    process.stdout.write(`  ✓ ${u.firstName} ${u.lastName} <${u.email}>\n`);
  }
  console.log();

  // 2. Create BUSINESS Groups (Group 0-5 map to User 0-5 as OWNER)
  console.log('🏪 Creating 8 BUSINESS groups...');
  const createdGroups = [];
  for (let i = 0; i < DUMMY_GROUPS.length; i++) {
    const g = DUMMY_GROUPS[i];
    const owner = createdUsers[i];
    const loc = KONSTANZ_LOCATIONS[i % KONSTANZ_LOCATIONS.length];

    const [group] = await db.insert(groups).values({
      name: g.name,
      type: g.type,
      subcategory: g.subcategory,
      description: g.description,
      latitude: loc.lat,
      longitude: loc.lng,
      addressStreet: loc.street,
      addressCity: loc.city,
      addressZip: loc.zip,
      isPublic: true,
      isVerified: g.isVerified,
      createdBy: owner.id,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Drizzle insert spread
    } as any).returning();

    // Membership: owner
    await db.insert(userGroups).values({
      userId: owner.id,
      groupId: group.id,
      roleInGroup: 'OWNER',
      isPrimary: true,
    });

    // Membership: add 1-2 random other members
    const memberCount = Math.floor(Math.random() * 2) + 1;
    for (let m = 0; m < memberCount; m++) {
      const memberIdx = (i + m + 6) % DUMMY_USERS.length; // offset into user list
      const member = createdUsers[memberIdx];
      if (member.id !== owner.id) {
        await db.insert(userGroups).values({
          userId: member.id,
          groupId: group.id,
          roleInGroup: m === 0 ? 'STAFF' : 'MEMBER',
          isPrimary: false,
        }).catch(() => {}); // ignore duplicate membership
      }
    }

    createdGroups.push(group);
    process.stdout.write(`  ✓ ${g.name} (${g.subcategory}, ${g.isVerified ? '✓' : '—'}verifiziert) @ ${loc.city}\n`);
  }
  console.log();

  // 3. Create Products
  console.log('📦 Creating products...');
  for (const gp of GROUP_PRODUCTS) {
    const group = createdGroups[gp.groupIdx];
    if (!group) continue;
    for (const p of gp.products) {
      await db.insert(products).values({
        groupId: group.id,
        name: p.name,
        category: p.category,
        unit: p.unit,
        priceCents: p.priceCents,
        stockQuantity: p.stockQuantity,
        isActive: true,
        description: p.description,
        createdBy: group.createdBy,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Drizzle insert spread
      } as any);
      process.stdout.write(`  + ${p.name} (${p.priceCents / 100}€)\n`);
    }
  }
  console.log();

  console.log('✅ Seed complete!');
  console.log('\nTest-Logins (alle Password: ' + PASSWORD + '):');
  for (const u of DUMMY_USERS) {
    console.log(`  ${u.email}`);
  }
  console.log('\nLandkreis Konstanz Coverage:');
  console.log(`  lat: 47.66–47.91, lng: 8.92–9.38`);
  console.log(`  Gruppen: ${createdGroups.length}`);
}

main()
  .then(async () => {
    await writePool.end();
    await readPool.end();
  })
  .catch(async (err) => {
    console.error('Seed failed:', err);
    await writePool.end().catch(() => undefined);
    await readPool.end().catch(() => undefined);
    process.exit(1);
  });
