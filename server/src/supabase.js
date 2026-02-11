import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY; // Use service key for backend

if (!supabaseUrl || !supabaseServiceKey) {
  console.warn('⚠️  Supabase credentials not found. Using local PostgreSQL.');
  console.warn('   To use Supabase, add SUPABASE_URL and SUPABASE_SERVICE_KEY to .env');
}

export const supabase = supabaseUrl && supabaseServiceKey
  ? createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: false
      }
    })
  : null;

export const isSupabaseEnabled = () => !!supabase;

// Helper function to convert pool.query to supabase
export const query = async (text, params = []) => {
  if (!supabase) {
    throw new Error('Supabase not configured. Please add credentials to .env');
  }

  // Parse SQL to determine the operation
  const operation = text.trim().split(' ')[0].toUpperCase();
  
  if (operation === 'SELECT') {
    return handleSelect(text, params);
  } else if (operation === 'INSERT') {
    return handleInsert(text, params);
  } else if (operation === 'UPDATE') {
    return handleUpdate(text, params);
  } else if (operation === 'DELETE') {
    return handleDelete(text, params);
  } else {
    // For complex queries, use RPC
    return supabase.rpc('execute_sql', { sql: text, params });
  }
};

// Simple SELECT converter
async function handleSelect(sql, params) {
  // Extract table name from SQL
  const tableMatch = sql.match(/FROM\s+(\w+)/i);
  if (!tableMatch) {
    throw new Error('Could not parse table name from SQL');
  }
  
  const table = tableMatch[1];
  const { data, error } = await supabase.from(table).select('*');
  
  if (error) throw error;
  return { rows: data };
}

// Simple INSERT converter
async function handleInsert(sql, params) {
  const tableMatch = sql.match(/INTO\s+(\w+)/i);
  if (!tableMatch) {
    throw new Error('Could not parse table name from SQL');
  }
  
  const table = tableMatch[1];
  const columnsMatch = sql.match(/\(([^)]+)\)/);
  
  if (!columnsMatch) {
    throw new Error('Could not parse columns from SQL');
  }
  
  const columns = columnsMatch[1].split(',').map(c => c.trim());
  const insertData = {};
  
  columns.forEach((col, idx) => {
    insertData[col] = params[idx];
  });
  
  const { data, error } = await supabase.from(table).insert(insertData).select();
  
  if (error) throw error;
  return { rows: data };
}

// Simple UPDATE converter
async function handleUpdate(sql, params) {
  const tableMatch = sql.match(/UPDATE\s+(\w+)/i);
  if (!tableMatch) {
    throw new Error('Could not parse table name from SQL');
  }
  
  const table = tableMatch[1];
  // You'll need to enhance this for your specific UPDATE queries
  throw new Error('UPDATE queries need manual conversion. See SUPABASE_MIGRATION.md');
}

// Simple DELETE converter
async function handleDelete(sql, params) {
  const tableMatch = sql.match(/FROM\s+(\w+)/i);
  if (!tableMatch) {
    throw new Error('Could not parse table name from SQL');
  }
  
  const table = tableMatch[1];
  // You'll need to enhance this for your specific DELETE queries
  throw new Error('DELETE queries need manual conversion. See SUPABASE_MIGRATION.md');
}

export default supabase;
