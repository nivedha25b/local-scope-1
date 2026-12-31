import * as SQLite from 'expo-sqlite';

const databaseName = 'local-scope.db';

export type Service = {
  id: string;
  name: string;
  category: string;
  description: string | null;
  phone_number: string;
  city: string | null;
  address: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

type ServiceRow = Omit<Service, 'is_active'> & {
  is_active: number;
};

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = SQLite.openDatabaseAsync(databaseName)
      .then(async (database) => {
        await database.execAsync(`
          PRAGMA foreign_keys = ON;

          CREATE TABLE IF NOT EXISTS services (
            id TEXT PRIMARY KEY NOT NULL,
            name TEXT NOT NULL,
            category TEXT NOT NULL,
            description TEXT,
            phone_number TEXT NOT NULL,
            city TEXT,
            address TEXT,
            is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
          );

          CREATE TABLE IF NOT EXISTS favorites (
            user_id TEXT NOT NULL,
            service_id TEXT NOT NULL REFERENCES services (id) ON DELETE CASCADE,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (user_id, service_id)
          );

          CREATE TABLE IF NOT EXISTS custom_numbers (
            id TEXT PRIMARY KEY NOT NULL,
            user_id TEXT NOT NULL,
            label TEXT NOT NULL,
            phone_number TEXT NOT NULL,
            notes TEXT,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
          );

          CREATE INDEX IF NOT EXISTS services_city_category_name_idx
            ON services (city, category, name);
          CREATE INDEX IF NOT EXISTS favorites_user_id_idx
            ON favorites (user_id);
          CREATE INDEX IF NOT EXISTS custom_numbers_user_id_idx
            ON custom_numbers (user_id);
        `);
        return database;
      })
      .catch((error: unknown) => {
        databasePromise = null;
        throw error;
      });
  }

  return databasePromise;
}

export async function saveServices(services: readonly Service[]): Promise<void> {
  const database = await getDatabase();

  await database.withExclusiveTransactionAsync(async (transaction) => {
    for (const service of services) {
      await transaction.runAsync(
        `INSERT INTO services (
          id, name, category, description, phone_number, city, address,
          is_active, created_at, updated_at
        ) VALUES (
          $id, $name, $category, $description, $phone_number, $city, $address,
          $is_active, $created_at, $updated_at
        )
        ON CONFLICT(id) DO UPDATE SET
          name = excluded.name,
          category = excluded.category,
          description = excluded.description,
          phone_number = excluded.phone_number,
          city = excluded.city,
          address = excluded.address,
          is_active = excluded.is_active,
          created_at = excluded.created_at,
          updated_at = excluded.updated_at`,
        {
          $id: service.id,
          $name: service.name,
          $category: service.category,
          $description: service.description,
          $phone_number: service.phone_number,
          $city: service.city,
          $address: service.address,
          $is_active: service.is_active ? 1 : 0,
          $created_at: service.created_at,
          $updated_at: service.updated_at,
        },
      );
    }
  });
}

export async function getServices(): Promise<Service[]> {
  const database = await getDatabase();
  const rows = await database.getAllAsync<ServiceRow>(
    `SELECT
      id, name, category, description, phone_number, city, address,
      is_active, created_at, updated_at
    FROM services
    WHERE is_active = 1
    ORDER BY city, category, name, id`,
  );

  return rows.map((row) => ({
    ...row,
    is_active: row.is_active === 1,
  }));
}
