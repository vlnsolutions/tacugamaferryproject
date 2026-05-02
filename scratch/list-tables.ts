
import { db } from '../lib/db';

async function listAllTables() {
    try {
        const res = await db.query(`
            SELECT 
                table_name, 
                (xpath('/row/cnt/text()', xml_count))[1]::text::int as row_count
            FROM (
                SELECT 
                    table_name, 
                    query_to_xml(format('select count(*) as cnt from %I', table_name), false, true, '') as xml_count
                FROM information_schema.tables 
                WHERE table_schema = 'public'
                AND table_type = 'BASE TABLE'
            ) AS counts
            ORDER BY table_name;
        `);
        console.log("\n--- TABLES IN YOUR LOCAL 'ticket' DATABASE ---\n");
        console.table(res.rows);
    } catch (err) {
        console.error("Error listing tables:", err);
    } finally {
        await db.end();
    }
}

listAllTables();
