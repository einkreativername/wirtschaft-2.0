/**
 * Konstanz-Demo-Daten. Idempotent: ein zweiter Lauf legt keine
 * weiteren User, Gruppen, Mitgliedschaften oder Produkte an.
 */
import { hash } from 'bcryptjs';
import { and, eq, inArray, isNull, sql } from 'drizzle-orm';
import { db } from './client.js';
import { groups, products, userGroups, users, type RoleInGroup } from './schema.js';

const PASSWORD = 'Test1234!';

const KONSTANZ_LOCATIONS = [
  { street: 'Hussenstraße 12', city: 'Konstanz', zip: '78462', lat: 47.661, lng: 9.175 },
  { street: 'Zähringerplatz 5', city: 'Konstanz', zip: '78464', lat: 47.724, lng: 9.170 },
  { street: 'Mainaustraße 36', city: 'Konstanz', zip: '78464', lat: 47.718, lng: 9.155 },
  { street: 'Wessenbergstraße 45', city: 'Konstanz', zip: '78462', lat: 47.663, lng: 9.178 },
  { street: 'Schänzleweg 3', city: 'Konstanz', zip: '78467', lat: 47.698, lng: 9.190 },
  { street: 'Bücklestraße 1', city: 'Konstanz', zip: '78467', lat: 47.692, lng: 9.170 },
  { street: 'Königstraße 22', city: 'Radolfzell', zip: '78315', lat: 47.740, lng: 8.970 },
  { street: 'Schaffhauser Straße 8', city: 'Singen', zip: '78224', lat: 47.760, lng: 8.840 },
  { street: 'Marktplatz 1', city: 'Stockach', zip: '78333', lat: 47.850, lng: 9.010 },
  { street: 'Bahnhofstraße 7', city: 'Tuttlingen', zip: '78532', lat: 47.985, lng: 8.825 },
];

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

const DUMMY_GROUPS = [
  {
    name: 'Bioland Hof Bauer',
    type: 'BUSINESS' as const,
    subcategory: 'LANDWIRTSCHAFT' as const,
    description: 'Bio-zertifizierter Familienbetrieb mit Gemüse, Obst und Eiern aus artgerechter Haltung.',
    isVerified: true,
  },
  {
    name: 'Tischlerei Weber & Söhne',
    type: 'BUSINESS' as const,
    subcategory: 'HANDWERK' as const,
    description: 'Traditionsreiche Schreinerei für Möbel nach Maß, Fenster und Innenausbau.',
    isVerified: true,
  },
  {
    name: 'Café am See',
    type: 'BUSINESS' as const,
    subcategory: 'GASTRO' as const,
    description: 'Gemütliches Café mit Kuchen, Kaffee und kleinen Speisen — direkt am Bodensee.',
    isVerified: false,
  },
  {
    name: 'Physio & Wellness Huber',
    type: 'BUSINESS' as const,
    subcategory: 'GESUNDHEIT' as const,
    description: 'Physiotherapie, Massagen und Wellness-Behandlungen für Körper und Geist.',
    isVerified: true,
  },
  {
    name: 'Bildungswerk Bodensee',
    type: 'BUSINESS' as const,
    subcategory: 'BILDUNG' as const,
    description: 'Volkshochschule mit Kursen in Sprachen, IT und Persönlichkeitsentwicklung.',
    isVerified: true,
  },
  {
    name: 'Haus & Garten Service Koch',
    type: 'BUSINESS' as const,
    subcategory: 'DIENSTLEISTUNG' as const,
    description: 'Gartenpflege, Haushaltsnahe Dienstleistungen und kleine Reparaturen.',
    isVerified: false,
  },
  {
    name: 'Obst- und Weinkiste Konstanz',
    type: 'BUSINESS' as const,
    subcategory: 'LANDWIRTSCHAFT' as const,
    description: 'Direktvermarktung von regionalem Obst, Gemüse und Bodensee-Weinen.',
    isVerified: true,
  },
  {
    name: 'Dienstleistungen am Bodensee',
    type: 'BUSINESS' as const,
    subcategory: 'DIENSTLEISTUNG' as const,
    description: 'Reinigungsdienste, Entrümpelung und Winterdienst für Privathaushalte.',
    isVerified: false,
  },
];

const GROUP_PRODUCTS: Array<{
  groupIdx: number;
  products: Array<{ name: string; category: string; unit: string; priceCents: number; stockQuantity: number; description: string }>;
}> = [
  {
    groupIdx: 0,
    products: [
      { name: 'Bio-Kartoffeln', category: 'GEMUESE', unit: 'kg', priceCents: 280, stockQuantity: 200, description: 'Festkochend, aus eigenem Anbau' },
      { name: 'Bio-Möhren', category: 'GEMUESE', unit: 'kg', priceCents: 320, stockQuantity: 150, description: 'Süß und knackig' },
      { name: 'Freilandeier', category: 'TIEREPRODUKTE', unit: 'stueck', priceCents: 60, stockQuantity: 80, description: 'Von glücklichen Hühnern' },
      { name: 'Bio-Äpfel', category: 'OBST', unit: 'kg', priceCents: 350, stockQuantity: 300, description: 'Sortenrein, keine Pestizide' },
      { name: 'Bio-Zwiebeln', category: 'GEMUESE', unit: 'kg', priceCents: 250, stockQuantity: 180, description: 'Lagerfähig und aromatisch' },
    ],
  },
  {
    groupIdx: 1,
    products: [
      { name: 'Massivholz-Schreibtisch', category: 'MOEBEL', unit: 'stueck', priceCents: 89000, stockQuantity: 2, description: 'Eiche massiv, 160x80cm' },
      { name: 'Regal nach Maß', category: 'MOEBEL', unit: 'stueck', priceCents: 45000, stockQuantity: 5, description: 'Buche, 5 Böden, auf Maß' },
      { name: 'Holzspielzeug-Set', category: 'KLEINWAREN', unit: 'set', priceCents: 3500, stockQuantity: 20, description: 'Bauklötze + Puzzle, Buchenholz' },
    ],
  },
  {
    groupIdx: 2,
    products: [
      { name: 'Hausgemachter Kuchen', category: 'GASTRO', unit: 'stueck', priceCents: 420, stockQuantity: 15, description: 'Täglich frisch, wechselnde Sorten' },
      { name: 'Kaffee Spezial', category: 'GETRAENKE', unit: 'tasse', priceCents: 350, stockQuantity: 999, description: 'Fairtrade, aus dem Bodenseeraum' },
      { name: 'Quiche Lorraine', category: 'GASTRO', unit: 'stueck', priceCents: 580, stockQuantity: 8, description: 'Frisch aus dem Ofen' },
    ],
  },
  {
    groupIdx: 3,
    products: [
      { name: 'Massage 60 Min', category: 'DIENSTLEISTUNG', unit: 'termin', priceCents: 6500, stockQuantity: 10, description: 'Rücken- oder Ganzkörper-Massage' },
      { name: 'Physiotherapie 45 Min', category: 'DIENSTLEISTUNG', unit: 'termin', priceCents: 7500, stockQuantity: 10, description: 'Medizinische Trainingstherapie' },
    ],
  },
  {
    groupIdx: 4,
    products: [
      { name: 'Excel-Grundkurs', category: 'BILDUNG', unit: 'kurs', priceCents: 8900, stockQuantity: 20, description: '8 Abendtermine, 18–20 Uhr' },
      { name: 'Spanisch A1', category: 'BILDUNG', unit: 'kurs', priceCents: 14900, stockQuantity: 15, description: '16 Termine, Beginners' },
    ],
  },
  {
    groupIdx: 5,
    products: [
      { name: 'Rasen mähen (bis 300m²)', category: 'DIENSTLEISTUNG', unit: 'einsatz', priceCents: 3500, stockQuantity: 50, description: 'Inklusive Rasenkanten' },
      { name: 'Heckenschneiden', category: 'DIENSTLEISTUNG', unit: 'einsatz', priceCents: 4500, stockQuantity: 50, description: 'Bis 2m Hecke' },
    ],
  },
  {
    groupIdx: 6,
    products: [
      { name: 'Obstkiste Saisonal', category: 'OBST', unit: 'kiste', priceCents: 2200, stockQuantity: 30, description: '5kg, wechselnd saisonal' },
      { name: 'Bodensee-Riesling 0.75l', category: 'WEIN', unit: 'flasche', priceCents: 890, stockQuantity: 100, description: 'Trocken, QbA, Jahrgang 2023' },
      { name: 'Apfelsaft 1l', category: 'SAFT', unit: 'liter', priceCents: 480, stockQuantity: 200, description: 'Direktsaft, naturtrüb' },
    ],
  },
  {
    groupIdx: 7,
    products: [
      { name: 'Unterhaltsreinigung (2h)', category: 'DIENSTLEISTUNG', unit: 'einsatz', priceCents: 6000, stockQuantity: 50, description: 'Büroreinigung oder Privat' },
    ],
  },
];

export const KONSTANZ_SEED_EMAILS = DUMMY_USERS.map((user) => user.email);
export const KONSTANZ_SEED_GROUP_NAMES = DUMMY_GROUPS.map((group) => group.name);
export const KONSTANZ_SEED_PRODUCT_TOTAL = GROUP_PRODUCTS.reduce((sum, group) => sum + group.products.length, 0);

export interface KonstanzSeedCounts {
  users: number;
  groups: number;
  products: number;
  memberships: number;
}

function log(message: string): void {
  if (process.env.NODE_ENV === 'test') return;
  console.log(message);
}

async function findUserByEmail(email: string) {
  const [row] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  return row;
}

async function ensureMembership(userId: number, groupId: number, role: RoleInGroup, isPrimary: boolean): Promise<void> {
  const [existing] = await db
    .select({ id: userGroups.id })
    .from(userGroups)
    .where(and(eq(userGroups.userId, userId), eq(userGroups.groupId, groupId), isNull(userGroups.deletedAt)))
    .limit(1);
  if (existing) return;
  await db.insert(userGroups).values({
    userId,
    groupId,
    roleInGroup: role,
    isPrimary,
  }).onConflictDoNothing();
}

/** Löscht nur die Konstanz-Demo-Zeilen (für --reset und Tests). */
export async function resetKonstanzSeed(): Promise<void> {
  const groupIds = db.select({ id: groups.id }).from(groups).where(inArray(groups.name, KONSTANZ_SEED_GROUP_NAMES));
  await db.delete(products).where(inArray(products.groupId, groupIds));
  await db.delete(userGroups).where(inArray(userGroups.groupId, groupIds));
  await db.delete(groups).where(inArray(groups.name, KONSTANZ_SEED_GROUP_NAMES));
  await db.delete(users).where(inArray(users.email, KONSTANZ_SEED_EMAILS));
}

export async function countKonstanzSeed(): Promise<KonstanzSeedCounts> {
  const userRows = await db.select({ id: users.id }).from(users).where(inArray(users.email, KONSTANZ_SEED_EMAILS));
  const groupRows = await db.select({ id: groups.id }).from(groups).where(inArray(groups.name, KONSTANZ_SEED_GROUP_NAMES));
  const groupIds = groupRows.map((group) => group.id);
  const productRows = groupIds.length === 0
    ? []
    : await db.select({ id: products.id }).from(products).where(inArray(products.groupId, groupIds));
  const membershipRows = groupIds.length === 0
    ? []
    : await db.select({ id: userGroups.id }).from(userGroups).where(inArray(userGroups.groupId, groupIds));
  return {
    users: userRows.length,
    groups: groupRows.length,
    products: productRows.length,
    memberships: membershipRows.length,
  };
}

export async function seedKonstanz(): Promise<KonstanzSeedCounts> {
  log('🌱 Starting Konstanz Seed...\n');
  log('👤 Creating 10 users...');
  const createdUsers: Array<{ id: number; loc: (typeof KONSTANZ_LOCATIONS)[number] }> = [];

  for (let i = 0; i < DUMMY_USERS.length; i++) {
    const person = DUMMY_USERS[i]!;
    const loc = KONSTANZ_LOCATIONS[i]!;
    const existing = await findUserByEmail(person.email);
    if (existing) {
      createdUsers.push({ id: existing.id, loc });
      log(`  · ${person.firstName} ${person.lastName} <${person.email}> (vorhanden)`);
      continue;
    }
    const passwordHash = await hash(PASSWORD, 10);
    const [user] = await db.insert(users).values({
      email: person.email,
      passwordHash,
      firstName: person.firstName,
      lastName: person.lastName,
      role: 'CONSUMER',
      onboarded: true,
    }).onConflictDoNothing({ target: users.email }).returning();
    const stored = user ?? await findUserByEmail(person.email);
    if (!stored) {
      throw new Error(`Konnte Demo-User ${person.email} nicht anlegen`);
    }
    createdUsers.push({ id: stored.id, loc });
    log(`  ✓ ${person.firstName} ${person.lastName} <${person.email}>`);
  }

  log('🏪 Creating 8 BUSINESS groups...');
  const createdGroups: Array<{ id: number; createdBy: number }> = [];

  for (let i = 0; i < DUMMY_GROUPS.length; i++) {
    const spec = DUMMY_GROUPS[i]!;
    const owner = createdUsers[i];
    if (!owner) continue;
    const loc = KONSTANZ_LOCATIONS[i % KONSTANZ_LOCATIONS.length]!;

    const [existingGroup] = await db
      .select({ id: groups.id, createdBy: groups.createdBy })
      .from(groups)
      .where(and(eq(groups.name, spec.name), isNull(groups.deletedAt)))
      .limit(1);

    const group = existingGroup ?? (await db.insert(groups).values({
      name: spec.name,
      type: spec.type,
      subcategory: spec.subcategory,
      description: spec.description,
      address: loc.street,
      city: loc.city,
      postalCode: loc.zip,
      latitude: loc.lat,
      longitude: loc.lng,
      isPublic: true,
      isVerified: spec.isVerified,
      createdBy: owner.id,
    }).returning())[0];

    if (!group) {
      throw new Error(`Konnte Gruppe ${spec.name} nicht anlegen`);
    }

    await ensureMembership(owner.id, group.id, 'OWNER', true);

    // Stabil statt zufällig, damit ein zweiter Lauf dieselben Mitgliedschaften trifft.
    const memberCount = 1 + (i % 2);
    for (let m = 0; m < memberCount; m++) {
      const memberIdx = (i + m + 6) % DUMMY_USERS.length;
      const member = createdUsers[memberIdx];
      if (!member || member.id === owner.id) continue;
      const role: RoleInGroup = m === 0 ? 'STAFF' : 'MEMBER';
      await ensureMembership(member.id, group.id, role, false);
    }

    createdGroups.push({ id: group.id, createdBy: group.createdBy ?? owner.id });
    log(`  ${existingGroup ? '·' : '✓'} ${spec.name}`);
  }

  log('📦 Creating products...');
  for (const bundle of GROUP_PRODUCTS) {
    const group = createdGroups[bundle.groupIdx];
    if (!group) continue;
    for (const product of bundle.products) {
      const [existingProduct] = await db
        .select({ id: products.id })
        .from(products)
        .where(and(
          eq(products.groupId, group.id),
          eq(products.name, product.name),
          isNull(products.deletedAt),
        ))
        .limit(1);
      if (existingProduct) continue;
      await db.insert(products).values({
        groupId: group.id,
        name: product.name,
        category: product.category as typeof products.$inferInsert.category,
        unit: product.unit as typeof products.$inferInsert.unit,
        priceCents: product.priceCents,
        stockQuantity: product.stockQuantity,
        isActive: true,
        description: product.description,
        createdBy: group.createdBy,
      });
      log(`  + ${product.name}`);
    }
  }

  const counts = await countKonstanzSeed();
  log(`✅ Seed complete! users=${counts.users} groups=${counts.groups} products=${counts.products}`);
  return counts;
}

/** Breiter Reset wie früher im CLI (`--reset`). */
export async function resetKonstanzSeedBroad(): Promise<void> {
  await db.execute(sql`DELETE FROM wirtschaft2.products WHERE group_id IN (SELECT id FROM wirtschaft2.groups WHERE name LIKE 'Bioland%' OR name LIKE 'Tischlerei%' OR name LIKE 'Café%' OR name LIKE 'Physio%' OR name LIKE 'Bildungswerk%' OR name LIKE 'Haus & Garten%' OR name LIKE 'Obst-%' OR name LIKE 'Dienstleistungen%')`);
  await db.execute(sql`DELETE FROM wirtschaft2.user_groups WHERE group_id IN (SELECT id FROM wirtschaft2.groups WHERE name LIKE 'Bioland%' OR name LIKE 'Tischlerei%' OR name LIKE 'Café%' OR name LIKE 'Physio%' OR name LIKE 'Bildungswerk%' OR name LIKE 'Haus & Garten%' OR name LIKE 'Obst-%' OR name LIKE 'Dienstleistungen%')`);
  await db.execute(sql`DELETE FROM wirtschaft2.groups WHERE name LIKE 'Bioland%' OR name LIKE 'Tischlerei%' OR name LIKE 'Café%' OR name LIKE 'Physio%' OR name LIKE 'Bildungswerk%' OR name LIKE 'Haus & Garten%' OR name LIKE 'Obst-%' OR name LIKE 'Dienstleistungen%'`);
  await db.execute(sql`DELETE FROM wirtschaft2.users WHERE email LIKE '%@wirtschaft.local'`);
}
